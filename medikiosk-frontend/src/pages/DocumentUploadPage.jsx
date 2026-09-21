import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePatient } from '../context/PatientContext';
import { useVisit } from '../context/VisitContext';
import DocumentUploader from '../components/documents/DocumentUploader';
import DocumentTimeline from '../components/documents/DocumentTimeline';
import { useTextToSpeech } from '../hooks/useTextToSpeech';
import { useLanguage } from '../context/LanguageContext';
import { useTranslation } from 'react-i18next';

const DocumentUploadPage = () => {
  const navigate = useNavigate();
  const { patient } = usePatient();
  const { visitId } = useVisit();
  const [hasStarted, setHasStarted] = useState(false);
  const { playAudio, stopAudio } = useTextToSpeech();
  const { selectedLanguage } = useLanguage();
  const { t } = useTranslation();

  useEffect(() => {
    // Accessibility: Auto-read on mount using Sarvam TTS in chosen language
    const introText = t('documents.introText', "If you have any old prescriptions, lab reports, or discharge papers, you can show them to us here. This is optional.");
    playAudio(introText, selectedLanguage);
    
    return () => {
      stopAudio();
    };
  }, [selectedLanguage, t]);

  useEffect(() => {
    // Redirect if context is missing
    if (!patient?.id || !visitId) {
      navigate('/auth');
    }
  }, [patient, visitId, navigate]);

  if (!patient?.id || !visitId) return null;

  return (
    <div className="min-h-screen bg-base py-8 px-4 sm:px-6 lg:px-8 flex flex-col">
      <div className="max-w-3xl mx-auto w-full flex-grow flex flex-col">
        
        {/* Header with Skip action */}
        <div className="flex justify-between items-start mb-10">
          <div className="flex-1">
            <h1 className="text-h1 font-semibold text-ink mb-2">
              {t('documents.title', 'Upload Medical Documents')}
            </h1>
            <p className="text-body-lg text-ink-muted max-w-2xl">
              {t('documents.subtext', 'If you have any old prescriptions, lab reports, or discharge papers, you can show them to us here. This is optional.')}
            </p>
          </div>
          <button 
            onClick={() => navigate('/summary')}
            className="ml-4 px-6 py-3 border border-primary text-primary rounded-lg text-body font-medium hover:bg-primary/5 transition-colors shrink-0 min-h-[56px]"
          >
            {t('documents.skipStep', 'Skip this step')}
          </button>
        </div>

        {/* Uploader Interface */}
        <div className="flex-grow">
          <DocumentUploader 
            patientId={patient.id} 
            onFinish={(documents) => {
              // Proceed to next screen
              navigate('/summary');
            }} 
          />
        </div>

        {/* Timeline Preview (Existing Documents) */}
        <div className="mt-8">
          <DocumentTimeline patientId={patient.id} />
        </div>
        
      </div>
    </div>
  );
};

export default DocumentUploadPage;
