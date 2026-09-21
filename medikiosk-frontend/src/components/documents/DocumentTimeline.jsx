import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { getPatientDocumentTimeline } from '../../services/documentService';
import DocumentPreviewCard from './DocumentPreviewCard';

const DocumentTimeline = ({ patientId }) => {
  const { t } = useTranslation();
  const [timeline, setTimeline] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let mounted = true;
    const fetchTimeline = async () => {
      try {
        setLoading(true);
        const data = await getPatientDocumentTimeline(patientId);
        if (mounted && data?.success) {
          setTimeline(data.data.timeline || []);
        }
      } catch (err) {
        if (mounted) setError(true);
        console.error('Failed to fetch document timeline', err);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    if (patientId) {
      fetchTimeline();
    }
    return () => { mounted = false; };
  }, [patientId]);

  if (loading || error || timeline.length === 0) {
    return null; // Fail silently or hide if empty/error/loading as per requirement
  }

  return (
    <div className="mt-8 pt-8 border-t border-border">
      <h3 className="text-h2 font-semibold text-ink mb-4">
        {t('documents.timelineTitle', 'You have documents on file from before')}
      </h3>
      <div className="space-y-4">
        {timeline.map((doc, idx) => {
          let summary = null;
          if (doc.extractedEntities) {
            const { diagnoses, medications, documentDate } = doc.extractedEntities;
            const parts = [];
            if (documentDate) parts.push(`Dated: ${new Date(documentDate).toLocaleDateString()}`);
            if (diagnoses?.length) parts.push(`${diagnoses.length} diagnosis(es)`);
            if (medications?.length) parts.push(`${medications.length} medication(s)`);
            summary = parts.join(' • ');
          }

          return (
            <motion.div 
              key={doc.documentId}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
            >
              <DocumentPreviewCard 
                document={doc}
                status="done"
                summary={summary}
              />
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

export default DocumentTimeline;
