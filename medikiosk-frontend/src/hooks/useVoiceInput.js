import { useState, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import useApi from './useApi';

export const useVoiceInput = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [error, setError] = useState(null);
  const mediaRecorder = useRef(null);
  const audioChunks = useRef([]);
  const { i18n } = useTranslation();
  const api = useApi();

  const startRecording = useCallback(async () => {
    try {
      setError(null);
      audioChunks.current = [];
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorder.current = new MediaRecorder(stream);
      
      mediaRecorder.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunks.current.push(event.data);
        }
      };

      mediaRecorder.current.start();
      setIsRecording(true);
    } catch (err) {
      console.error('Error accessing microphone:', err);
      setError('Microphone access denied or unavailable.');
    }
  }, []);

  const stopRecording = useCallback(() => {
    return new Promise((resolve, reject) => {
      if (!mediaRecorder.current) {
        resolve('');
        return;
      }

      mediaRecorder.current.onstop = async () => {
        const audioBlob = new Blob(audioChunks.current, { type: 'audio/webm' });
        setIsRecording(false);
        
        // Stop all tracks to release microphone
        mediaRecorder.current.stream.getTracks().forEach(track => track.stop());
        
        try {
          const formData = new FormData();
          formData.append('audio', audioBlob, 'audio.webm');
          formData.append('languageCode', i18n.language || 'en-IN'); // default to en-IN if not set

          const response = await api.post('/voice/transcribe', formData, {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          });

          if (response.success) {
            resolve(response.data.transcribedText || '');
          } else {
            setError(response.message || 'Transcription failed');
            resolve('');
          }
        } catch (err) {
          console.error('Transcription API error:', err);
          setError('Failed to process audio. Please try again.');
          resolve('');
        }
      };

      mediaRecorder.current.stop();
    });
  }, [api, i18n.language]);

  return { startRecording, stopRecording, isRecording, error };
};
