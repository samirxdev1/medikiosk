import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { uploadDocument, processDocument, extractEntities } from '../../services/documentService';
import DocumentPreviewCard from './DocumentPreviewCard';
import ThinkingOrb from '../common/ThinkingOrb';

const DocumentUploader = ({ patientId, onFinish }) => {
  const { t } = useTranslation();
  const [documents, setDocuments] = useState([]);
  
  // States: 'SELECT_TYPE' | 'CAPTURE' | 'CONFIRM' | 'PROCESSING' | 'LIST'
  const [step, setStep] = useState('SELECT_TYPE');
  const [selectedType, setSelectedType] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [pipelineState, setPipelineState] = useState('uploading'); // 'uploading', 'ocr', 'extract'
  const [pipelineError, setPipelineError] = useState(null);
  
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  const documentTypes = [
    { id: 'prescription', label: t('documents.prescription', 'Prescription'), icon: '📝' },
    { id: 'lab-report', label: t('documents.labReport', 'Lab Report'), icon: '🔬' },
    { id: 'discharge-summary', label: t('documents.dischargeSummary', 'Discharge Summary'), icon: '🏥' }
  ];

  const handleTypeSelect = (type) => {
    setSelectedType(type);
    setStep('CAPTURE');
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Client-side validation
    const validTypes = ['image/jpeg', 'image/png', 'application/pdf'];
    if (!validTypes.includes(file.type)) {
      setPipelineError(t('documents.validFileError', "Please select a JPEG, PNG, or PDF file."));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setPipelineError(t('documents.fileTooLargeError', "This file is too large, please choose a smaller one (up to 5MB) or take a lower-resolution photo."));
      return;
    }

    setPipelineError(null);
    setSelectedFile(file);
    setStep('CONFIRM');
  };

  const startPipeline = async () => {
    setStep('PROCESSING');
    setPipelineError(null);
    setPipelineState('uploading');

    let documentId = null;
    let uploadedDoc = null;

    try {
      // 1. Upload
      const uploadRes = await uploadDocument(selectedFile, patientId, selectedType);
      if (!uploadRes.success) throw new Error(uploadRes.message || 'STORAGE_UPLOAD_FAILED');
      
      documentId = uploadRes.data.documentId;
      uploadedDoc = { ...uploadRes.data, rawFile: selectedFile };

      // 2. OCR (Process)
      setPipelineState('ocr');
      try {
        await processDocument(documentId);
      } catch (ocrErr) {
        console.warn('OCR failed, continuing gracefully', ocrErr);
        // Non-fatal, attach a note and finish
        completePipeline(uploadedDoc, "We've saved your document, though we couldn't read the text automatically this time. The doctor will still be able to view the image.");
        return;
      }

      // 3. Extract
      setPipelineState('extract');
      try {
        const extractRes = await extractEntities(documentId);
        
        // Generate patient-friendly summary (hide isAbnormal)
        let friendlySummary = "Saved successfully.";
        if (extractRes.success && extractRes.data?.extractedEntities) {
           const { diagnoses, medications } = extractRes.data.extractedEntities;
           const parts = [];
           if (medications?.length) parts.push(`${medications.length} medicine(s)`);
           if (diagnoses?.length) parts.push(`${diagnoses.length} diagnosis(es)`);
           if (parts.length > 0) {
             friendlySummary = `We found: ${parts.join(', ')} mentioned.`;
           }
        }
        completePipeline(uploadedDoc, friendlySummary);
      } catch (extErr) {
        console.warn('Extraction failed, continuing gracefully', extErr);
        completePipeline(uploadedDoc, "We've saved your document, but couldn't organize all the details. The doctor will still be able to view it.");
      }

    } catch (err) {
      // Fatal upload error
      console.error('Pipeline fatal error:', err);
      let errMsg = t('documents.generalError', "Something went wrong uploading your file. Please try again.");
      if (err.message.includes('FILE_TOO_LARGE') || err.response?.status === 413) {
        errMsg = t('documents.fileTooLargeError', "This file is too large, please choose a smaller one or take a lower-resolution photo.");
      }
      setPipelineError(errMsg);
      setStep('CONFIRM'); // Let them retry the upload
    }
  };

  const completePipeline = (doc, summary) => {
    setDocuments(prev => [...prev, { ...doc, friendlySummary: summary }]);
    setStep('LIST');
    setSelectedFile(null);
    setSelectedType(null);
  };

  const handleRemove = (indexToRemove) => {
    setDocuments(prev => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const renderOrbState = () => {
    const labels = {
      'uploading': t('documents.uploading', 'Uploading your document...'),
      'ocr': t('documents.reading', 'Reading your document...'),
      'extract': t('documents.organizing', 'Organizing the details...')
    };

    return (
      <div className="flex flex-col items-center justify-center py-12">
        <ThinkingOrb state="working" />
        <p className="mt-6 text-h2 font-medium text-ink">{labels[pipelineState]}</p>
        
        {/* Step Indicator */}
        <div className="flex gap-2 mt-6">
          <div className={`h-2 w-8 rounded-full transition-colors ${pipelineState === 'uploading' || pipelineState === 'ocr' || pipelineState === 'extract' ? 'bg-primary' : 'bg-border'}`} />
          <div className={`h-2 w-8 rounded-full transition-colors ${pipelineState === 'ocr' || pipelineState === 'extract' ? 'bg-primary' : 'bg-border'}`} />
          <div className={`h-2 w-8 rounded-full transition-colors ${pipelineState === 'extract' ? 'bg-primary' : 'bg-border'}`} />
        </div>
      </div>
    );
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <AnimatePresence mode="wait">
        
        {step === 'SELECT_TYPE' && (
          <motion.div 
            key="select-type"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            <h2 className="text-h2 font-semibold text-ink text-center">
              {t('documents.selectTypeTitle', 'What kind of document is this?')}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {documentTypes.map((type, idx) => (
                <motion.button
                  key={type.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  onClick={() => handleTypeSelect(type.id)}
                  className="p-6 bg-surface border border-border rounded-xl shadow-sm flex flex-col items-center justify-center gap-4 hover:border-primary focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all min-h-[120px]"
                >
                  <span className="text-4xl">{type.icon}</span>
                  <span className="text-body-lg font-medium text-ink">{type.label}</span>
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}

        {step === 'CAPTURE' && (
          <motion.div
            key="capture"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6 text-center"
          >
            <h2 className="text-h2 font-semibold text-ink">
              {t('documents.captureTitle', 'How would you like to add it?')}
            </h2>
            {pipelineError && (
              <div className="p-4 bg-alert-bg text-alert rounded-lg text-body">
                {pipelineError}
              </div>
            )}
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button 
                onClick={() => cameraInputRef.current?.click()}
                className="px-8 py-4 bg-primary text-white rounded-lg text-body-lg font-medium shadow-sm hover:bg-primary-dark transition-colors flex items-center justify-center gap-2 min-h-[56px]"
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                {t('documents.takePhotoButton', 'Take Photo')}
              </button>
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="px-8 py-4 border-2 border-primary text-primary rounded-lg text-body-lg font-medium hover:bg-primary/5 transition-colors flex items-center justify-center gap-2 min-h-[56px]"
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
                {t('documents.chooseFileButton', 'Choose File')}
              </button>
            </div>
            <button 
              onClick={() => { setStep('SELECT_TYPE'); setPipelineError(null); }}
              className="mt-4 text-primary font-medium text-body p-2"
            >
              {t('documents.goBack', 'Go Back')}
            </button>

            {/* Hidden inputs */}
            <input 
              type="file" 
              accept="image/*" 
              capture="environment" 
              className="hidden" 
              ref={cameraInputRef} 
              onChange={handleFileChange} 
            />
            <input 
              type="file" 
              accept="image/jpeg,image/png,application/pdf" 
              className="hidden" 
              ref={fileInputRef} 
              onChange={handleFileChange} 
            />
          </motion.div>
        )}

        {step === 'CONFIRM' && (
          <motion.div
            key="confirm"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            <h2 className="text-h2 font-semibold text-ink text-center">
              {t('documents.confirmTitle', 'Does this look right?')}
            </h2>
            
            {pipelineError && (
              <div className="p-4 bg-alert-bg text-alert rounded-lg text-body text-center">
                {pipelineError}
              </div>
            )}

            <DocumentPreviewCard 
              document={{ rawFile: selectedFile, type: selectedType }}
              status="pending"
            />
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button 
                onClick={startPipeline}
                className="px-8 py-4 bg-primary text-white rounded-lg text-body-lg font-medium shadow-sm hover:bg-primary-dark transition-colors min-h-[56px]"
              >
                {t('documents.confirmAndUpload', 'Confirm & Upload')}
              </button>
              <button 
                onClick={() => { setSelectedFile(null); setStep('CAPTURE'); setPipelineError(null); }}
                className="px-8 py-4 border border-primary text-primary rounded-lg text-body-lg font-medium hover:bg-primary/5 transition-colors min-h-[56px]"
              >
                {t('documents.chooseDifferentFile', 'Choose Different File')}
              </button>
            </div>
          </motion.div>
        )}

        {step === 'PROCESSING' && (
          <motion.div
            key="processing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {renderOrbState()}
          </motion.div>
        )}

        {step === 'LIST' && (
          <motion.div
            key="list"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            <h2 className="text-h2 font-semibold text-ink">
              {t('documents.documentsAdded', { count: documents.length, defaultValue: `Documents added: ${documents.length}` })}
            </h2>
            
            <div className="space-y-4">
              {documents.map((doc, idx) => (
                <DocumentPreviewCard 
                  key={doc.documentId || idx}
                  document={doc}
                  status="done"
                  summary={doc.friendlySummary}
                  onRemove={() => handleRemove(idx)}
                />
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-4 pt-4 border-t border-border">
              <button 
                onClick={() => onFinish(documents)}
                className="flex-1 px-8 py-4 bg-primary text-white rounded-lg text-body-lg font-medium shadow-sm hover:bg-primary-dark transition-colors min-h-[56px]"
              >
                {t('documents.continue', 'Continue')}
              </button>
              <button 
                onClick={() => setStep('SELECT_TYPE')}
                className="flex-1 px-8 py-4 border-2 border-primary text-primary rounded-lg text-body-lg font-medium hover:bg-primary/5 transition-colors min-h-[56px]"
              >
                {t('documents.addAnother', 'Add Another Document')}
              </button>
            </div>
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
};

export default DocumentUploader;
