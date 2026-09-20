import React, { useRef, useEffect, useState } from 'react';
import ChatBubble from './ChatBubble';
import TouchOptionsPanel from './TouchOptionsPanel';
import RedFlagAlert from './RedFlagAlert';
import ThinkingOrb from '../common/ThinkingOrb';
import VoiceInputButton from '../common/VoiceInputButton';
import { Volume2, Send, CheckCircle2 } from 'lucide-react';
import { useTextToSpeech } from '../../hooks/useTextToSpeech';
import { useLanguage } from '../../context/LanguageContext';

const ConversationInterface = ({
  messages = [],
  currentQuestion = null,
  orbState = 'breathing',
  isRedFlag = false,
  redFlagSymptom = null,
  onAcknowledgeRedFlag,
  isAyushMode = false,
  isReadyToComplete = false,
  voiceStatus = 'idle',
  onStartVoice,
  onStopVoice,
  onSubmitText,
  onSelectOption,
  onFinish,
  isLoading = false
}) => {
  const [textInput, setTextInput] = useState('');
  const messagesEndRef = useRef(null);
  const { playAudio, isPlayingAudio } = useTextToSpeech();
  const { selectedLanguage } = useLanguage();

  // Auto-scroll smoothly to latest
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, currentQuestion]);

  const handleSubmitText = (e) => {
    e.preventDefault();
    if (textInput.trim() && !isLoading) {
      onSubmitText(textInput.trim());
      setTextInput('');
    }
  };

  const lastSpokenTextRef = useRef('');

  const handleReadAloud = () => {
    if (currentQuestion?.text) {
      lastSpokenTextRef.current = currentQuestion.text;
      playAudio(currentQuestion.text, selectedLanguage);
    }
  };

  // Auto-read each new AI question aloud using Sarvam AI TTS
  useEffect(() => {
    if (currentQuestion?.text && currentQuestion.text !== lastSpokenTextRef.current) {
      handleReadAloud();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentQuestion?.text]);

  const showQuestionArea = currentQuestion && !isLoading;

  return (
    <div className="flex flex-col h-[calc(100vh-80px)] bg-base">
      {isRedFlag && (
        <RedFlagAlert 
          symptom={redFlagSymptom} 
          onAcknowledge={onAcknowledgeRedFlag} 
        />
      )}

      {/* Main scrollable chat area */}
      <div className="flex-1 overflow-y-auto px-4 py-8 sm:px-8">
        <div className="max-w-4xl mx-auto flex flex-col min-h-full justify-end">
          
          {/* History */}
          <div className="flex flex-col gap-2 w-full mb-8">
            {messages.map((msg, idx) => (
              <ChatBubble 
                key={idx} 
                message={msg.text} 
                isAi={msg.isAi} 
                timestamp={msg.timestamp} 
              />
            ))}
          </div>

          {/* Current Question / AI Speaker Area */}
          {showQuestionArea && (
            <div className="flex flex-col items-center justify-center py-8 px-4 bg-surface rounded-2xl shadow-card border border-border mb-8 animate-fade-in-up">
              
              <div className="flex items-center gap-4 mb-6">
                <ThinkingOrb state={orbState} />
                {isAyushMode && messages.length > 4 && (
                  <span className="px-3 py-1 bg-success/10 text-success rounded-full text-caption font-medium border border-success/20">
                    Ayurvedic Assessment
                  </span>
                )}
              </div>

              <div className="flex items-start gap-4 max-w-2xl w-full">
                <h2 className="text-h2 text-ink text-center flex-1 leading-snug">
                  {currentQuestion.text}
                </h2>
                <button
                  onClick={handleReadAloud}
                  className="p-3 text-primary bg-primary/10 rounded-full hover:bg-primary/20 transition-colors focus:outline-none focus:ring-[3px] focus:ring-primary flex-shrink-0"
                  aria-label="Read question aloud again"
                >
                  <Volume2 className="w-6 h-6" />
                </button>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Area (Pinned to bottom) */}
      <div className="bg-surface border-t border-border p-4 sm:p-6 sm:pb-8 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
        <div className="max-w-4xl mx-auto">
          
          {currentQuestion?.type === 'multiple_choice' ? (
            <div className="flex flex-col gap-6">
              <TouchOptionsPanel 
                options={currentQuestion.touchOptions} 
                onSelect={onSelectOption} 
              />
              <div className="flex items-center justify-center pt-2">
                <span className="text-body text-ink-muted mr-4">Or</span>
                <VoiceInputButton 
                  status={voiceStatus} 
                  onClick={voiceStatus === 'listening' ? onStopVoice : onStartVoice} 
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <form onSubmit={handleSubmitText} className="flex gap-4">
                <div className="flex-1 relative">
                  {/* Visually hidden label for accessibility, visible placeholder as requested? 
                      Wait, DESIGN.md: "Label always visible above the field (never placeholder-as-label)".
                      Let's add a visual label. */}
                  <label htmlFor="text-answer" className="block text-body text-ink mb-2">
                    Type your answer here:
                  </label>
                  <div className="flex gap-3">
                    <input
                      id="text-answer"
                      type="text"
                      value={textInput}
                      onChange={(e) => setTextInput(e.target.value)}
                      disabled={isLoading}
                      className="flex-1 min-h-[56px] px-4 rounded-lg border border-border focus:border-primary focus:ring-[3px] focus:ring-primary focus:ring-offset-2 text-body-lg text-ink bg-white shadow-sm disabled:bg-base disabled:text-ink-muted"
                    />
                    <button
                      type="submit"
                      disabled={!textInput.trim() || isLoading}
                      className="min-h-[56px] px-6 bg-primary text-white rounded-lg flex items-center justify-center gap-2 font-medium hover:bg-primary-dark disabled:bg-border disabled:text-ink-muted transition-colors focus:outline-none focus:ring-[3px] focus:ring-primary focus:ring-offset-2"
                      aria-label="Send message"
                    >
                      <Send className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </form>
              
              <div className="flex items-center justify-center mt-2">
                <VoiceInputButton 
                  status={voiceStatus} 
                  onClick={voiceStatus === 'listening' ? onStopVoice : onStartVoice} 
                />
              </div>
            </div>
          )}

          {/* Finish Affordances */}
          <div className="mt-8 pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4">
            <button
              onClick={onFinish}
              className="text-primary hover:text-primary-dark text-body font-medium px-4 py-2 rounded-lg focus:outline-none focus:ring-[3px] focus:ring-primary"
            >
              I'm done answering (Finish early)
            </button>

            {isReadyToComplete && (
              <button
                onClick={onFinish}
                className="min-h-[56px] px-8 bg-success text-white rounded-lg flex items-center gap-2 text-body-lg font-medium hover:bg-success/90 transition-colors focus:outline-none focus:ring-[3px] focus:ring-success focus:ring-offset-2"
              >
                <CheckCircle2 className="w-6 h-6" />
                Finish Interview
              </button>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};

export default ConversationInterface;
