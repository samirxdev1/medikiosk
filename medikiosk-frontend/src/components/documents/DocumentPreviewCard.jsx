import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

const DocumentPreviewCard = ({
  document,
  onRemove,
  status = 'done', // 'pending', 'working', 'done', 'error'
  statusText,
  summary
}) => {
  const [previewUrl, setPreviewUrl] = useState(null);

  useEffect(() => {
    // Generate object URL for raw files if not already provided via fileUrl
    if (document?.rawFile && document.rawFile.type.startsWith('image/')) {
      const url = URL.createObjectURL(document.rawFile);
      setPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    } else if (document?.fileUrl && document?.type !== 'pdf') {
       setPreviewUrl(document.fileUrl);
    }
  }, [document]);

  const fileName = document?.fileName || document?.rawFile?.name || 'Document';
  const typeLabel = {
    'prescription': 'Prescription',
    'lab-report': 'Lab Report',
    'discharge-summary': 'Discharge Summary'
  }[document?.type] || document?.type || 'Document';

  const isPdf = document?.rawFile?.type === 'application/pdf' || document?.fileName?.toLowerCase().endsWith('.pdf');

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className="flex items-center p-4 bg-surface rounded-xl border border-border shadow-sm mb-4"
      role="group"
      aria-label={`${typeLabel}: ${fileName}`}
    >
      <div className="w-16 h-16 shrink-0 bg-base rounded-lg border border-border flex items-center justify-center overflow-hidden mr-4">
        {previewUrl && !isPdf ? (
          <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
        ) : (
          <svg className="w-8 h-8 text-ink-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
          </svg>
        )}
      </div>
      
      <div className="flex-grow min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="inline-block px-2 py-0.5 rounded text-caption bg-primary/10 text-primary font-medium">
            {typeLabel}
          </span>
          {status === 'done' && (
            <motion.span 
              initial={{ scale: 0 }} 
              animate={{ scale: 1 }} 
              className="text-success flex items-center"
            >
              <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            </motion.span>
          )}
        </div>
        <h4 className="text-body-lg font-medium text-ink truncate" title={fileName}>
          {fileName}
        </h4>
        
        {statusText && (
          <p className={`text-body mt-1 ${status === 'error' ? 'text-alert' : 'text-ink-muted'}`}>
            {statusText}
          </p>
        )}
        {summary && status === 'done' && (
          <p className="text-body text-ink-muted mt-2 bg-base p-2 rounded border border-border/50">
            {summary}
          </p>
        )}
      </div>

      {onRemove && (
        <button
          onClick={onRemove}
          className="ml-4 p-2 text-ink-muted hover:text-alert transition-colors"
          aria-label="Remove document"
        >
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      )}
    </motion.div>
  );
};

export default DocumentPreviewCard;
