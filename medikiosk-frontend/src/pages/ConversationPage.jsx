import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import ConversationInterface from '../components/conversation/ConversationInterface';
import { startConversation, nextTurn, completeConversation, getConversation, transcribeVoice } from '../services/conversationService';
import { useLanguage } from '../context/LanguageContext';
import { useTranslation } from 'react-i18next';

const ConversationPage = () => {
  const navigate = useNavigate();
  const { selectedLanguage } = useLanguage();
  
  const [conversationId, setConversationId] = useState(null);
  const [visitId, setVisitId] = useState(null);
  const [messages, setMessages] = useState([]);
  
  const { t } = useTranslation();
  
  // Initial state maps to the Chief Complaint prompt
  const [currentQuestion, setCurrentQuestion] = useState({
    text: t('conversation.initialQuestion', "What brings you in today?"),
    type: "open_ended",
    touchOptions: null
  });
  
  const [orbState, setOrbState] = useState('breathing');
  const [isLoading, setIsLoading] = useState(false);
  const [isRedFlag, setIsRedFlag] = useState(false);
  const [redFlagSymptom, setRedFlagSymptom] = useState(null);
  const [isReadyToComplete, setIsReadyToComplete] = useState(false);
  
  // We determine isAyushMode by checking if the department from sessionStorage has 'ayurveda'
  const [isAyushMode, setIsAyushMode] = useState(false);

  // Voice recording state
  const [voiceStatus, setVoiceStatus] = useState('idle'); // idle, listening, success, error
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  useEffect(() => {
    // 1. Setup session info
    const storedVisitId = sessionStorage.getItem('visitId');
    const storedConvId = sessionStorage.getItem('conversationId');
    const department = sessionStorage.getItem('department') || '';
    
    if (storedVisitId) setVisitId(storedVisitId);
    if (department.includes('ayurveda')) setIsAyushMode(true);

    // 2. Resume conversation if exists
    if (storedConvId) {
      resumeConversation(storedConvId);
    }
  }, []);

  const resumeConversation = async (cId) => {
    setOrbState('connecting');
    setIsLoading(true);
    try {
      const result = await getConversation(cId);
      const conv = result.conversation;
      
      setConversationId(cId);
      
      // Reconstruct history
      const history = [];
      if (conv.chiefComplaint) {
        history.push({ text: conv.chiefComplaint, isAi: false, timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) });
      }
      if (conv.turns && conv.turns.length > 0) {
        conv.turns.forEach(turn => {
          if (turn.question) history.push({ text: turn.question, isAi: true, timestamp: '' });
          if (turn.answer) history.push({ text: turn.answer, isAi: false, timestamp: '' });
        });
      }
      setMessages(history);

      // Set current question if not completed
      if (conv.status !== 'completed' && conv.currentQuestion) {
        setCurrentQuestion({
          text: conv.currentQuestion,
          type: conv.questionType || 'open_ended',
          touchOptions: conv.touchOptions || null
        });
        setIsReadyToComplete(conv.isReadyToComplete || false);
      } else if (conv.status === 'completed') {
        navigate('/documents');
      }
    } catch (error) {
      console.error('Failed to resume conversation', error);
    } finally {
      setOrbState('breathing');
      setIsLoading(false);
    }
  };

  const handleStartConversation = async (chiefComplaint) => {
    const cleanComplaint = typeof chiefComplaint === 'string' ? chiefComplaint.trim() : '';
    if (!cleanComplaint) return;

    if (!visitId) {
      console.error('No visitId found to start conversation');
      return;
    }
    
    setOrbState('connecting');
    setIsLoading(true);
    
    // Optimistically add the patient's message
    const newMessage = { 
      text: cleanComplaint, 
      isAi: false, 
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setMessages(prev => [...prev, newMessage]);

    try {
      const result = await startConversation(visitId, cleanComplaint, selectedLanguage);
      
      setConversationId(result.conversationId);
      sessionStorage.setItem('conversationId', result.conversationId);
      
      // Add AI's first response
      setMessages(prev => [...prev, {
        text: result.question,
        isAi: true,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
      
      setCurrentQuestion({
        text: result.question,
        type: result.questionType,
        touchOptions: result.touchOptions
      });
      
      if (result.isRedFlag) {
        setIsRedFlag(true);
        setRedFlagSymptom(result.redFlagSymptom);
      }
    } catch (error) {
      console.error('Failed to start conversation', error);
      // Revert optimistic user message on error
      setMessages(prev => prev.slice(0, -1));
      setCurrentQuestion({
        text: "I'm sorry, I had trouble connecting. Your answer is saved safely. Please continue when you're ready.",
        type: 'open_ended',
        touchOptions: null
      });
    } finally {
      setOrbState('breathing');
      setIsLoading(false);
    }
  };

  const handleNextTurn = async (answer, inputMode) => {
    const cleanAnswer = typeof answer === 'string' ? answer.trim() : '';
    if (!cleanAnswer) return;

    if (!conversationId) {
      return handleStartConversation(cleanAnswer); // Treat as chief complaint if no conv yet
    }

    setOrbState('solving');
    setIsLoading(true);
    
    const newMessage = { 
      text: cleanAnswer, 
      isAi: false, 
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setMessages(prev => [...prev, newMessage]);

    try {
      const result = await nextTurn(conversationId, cleanAnswer, inputMode);
      
      setMessages(prev => [...prev, {
        text: result.question,
        isAi: true,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
      
      setCurrentQuestion({
        text: result.question,
        type: result.questionType,
        touchOptions: result.touchOptions
      });
      
      setIsReadyToComplete(result.isReadyToComplete);
      
      if (result.isRedFlag) {
        setIsRedFlag(true);
        setRedFlagSymptom(result.redFlagSymptom);
      }
    } catch (error) {
      console.error('Failed to process next turn', error);
      // Revert optimistic user message on error
      setMessages(prev => prev.slice(0, -1));
      setCurrentQuestion({
        text: "I didn't quite catch that properly due to a connection issue. Could you please try again?",
        type: 'open_ended',
        touchOptions: null
      });
    } finally {
      setOrbState('breathing');
      setIsLoading(false);
    }
  };

  const handleFinish = async () => {
    if (!conversationId) return navigate('/documents');
    
    setIsLoading(true);
    try {
      await completeConversation(conversationId);
      
      // Clear from session if we are fully done with it
      sessionStorage.removeItem('conversationId');
      
      // Brief confirming message before navigate
      setMessages(prev => [...prev, {
        text: "Thank you for answering. Your consultation summary is ready.",
        isAi: true,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
      
      setTimeout(() => {
        navigate('/documents');
      }, 2000);
    } catch (error) {
      console.error('Failed to complete conversation', error);
      // Navigate anyway to unblock patient
      navigate('/documents');
    }
  };

  const startVoiceRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorderRef.current.onstop = processVoiceInput;
      
      mediaRecorderRef.current.start();
      setVoiceStatus('listening');
      setOrbState('listening');
    } catch (error) {
      console.error('Mic access denied or unavailable', error);
      setVoiceStatus('error');
    }
  };

  const stopVoiceRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
      // Stop all audio tracks to release microphone
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
  };

  const processVoiceInput = async () => {
    setVoiceStatus('idle');
    setOrbState('working');
    setIsLoading(true);

    const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });

    try {
      const langCode = selectedLanguage
        ? (selectedLanguage.includes('-') ? selectedLanguage : `${selectedLanguage}-IN`)
        : 'en-IN';

      const result = await transcribeVoice(audioBlob, langCode);
      const transcribedText = result?.transcribedText?.trim();

      if (!transcribedText) {
        setVoiceStatus('error');
        setOrbState('breathing');
        setIsLoading(false);
        setTimeout(() => setVoiceStatus('idle'), 3000);
        setCurrentQuestion(prev => ({
          ...prev,
          text: t('conversation.noVoiceCaught', "We didn't catch any speech. Please try speaking again or type your answer below.")
        }));
        return;
      }
      
      setVoiceStatus('success');
      setTimeout(() => setVoiceStatus('idle'), 2000);
      
      // Auto-submit the transcribed text
      handleNextTurn(transcribedText, 'voice');
    } catch (error) {
      console.error('Failed to transcribe voice', error);
      setVoiceStatus('error');
      setOrbState('breathing');
      setIsLoading(false);
      setTimeout(() => setVoiceStatus('idle'), 3000);
      
      // Fallback message for transcription failure
      setCurrentQuestion(prev => ({
        ...prev,
        text: t('conversation.voiceError', "We didn't catch that, please try again. You can also type your answer.")
      }));
    }
  };

  return (
    <ConversationInterface
      messages={messages}
      currentQuestion={currentQuestion}
      orbState={orbState}
      isRedFlag={isRedFlag}
      redFlagSymptom={redFlagSymptom}
      onAcknowledgeRedFlag={() => setIsRedFlag(false)}
      isAyushMode={isAyushMode}
      isReadyToComplete={isReadyToComplete}
      voiceStatus={voiceStatus}
      onStartVoice={startVoiceRecording}
      onStopVoice={stopVoiceRecording}
      onSubmitText={(text) => handleNextTurn(text, 'text')}
      onSelectOption={(option) => handleNextTurn(option, 'touch')}
      onFinish={handleFinish}
      isLoading={isLoading || orbState === 'working' || orbState === 'solving'}
    />
  );
};

export default ConversationPage;
