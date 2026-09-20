import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, RefreshCw, ArrowLeft, Loader2 } from 'lucide-react';

import PhysicianLayout from '../../components/physician/PhysicianLayout';
import PatientDemographicsHeader from '../../components/physician/PatientDemographicsHeader';
import StructuredSummaryPanel from '../../components/physician/StructuredSummaryPanel';
import SummaryActionBar from '../../components/physician/SummaryActionBar';
import ConversationTranscript from '../../components/physician/ConversationTranscript';
import DocumentTimelinePanel from '../../components/physician/DocumentTimelinePanel';
import FhirExportPanel from '../../components/physician/FhirExportPanel';
import { usePhysicianAuth } from '../../context/PhysicianAuthContext';
import { getFullRecord } from '../../services/physicianService';

const PatientFullRecordPage = () => {
  const { visitId } = useParams();
  const navigate = useNavigate();
  const { logout } = usePhysicianAuth();

  const [status, setStatus] = useState('loading'); // 'loading' | 'success' | 'error' | 'not_found'
  const [record, setRecord] = useState(null);
  const [error, setError] = useState(null);
  const [summary, setSummary] = useState(null);

  const fetchRecord = useCallback(async () => {
    setStatus('loading');
    setError(null);
    try {
      const data = await getFullRecord(visitId);
      setRecord(data);
      setSummary(data.summary || null);
      setStatus('success');
    } catch (err) {
      console.error('[PatientFullRecordPage] Full-record fetch failed:', err);
      if (err.status === 403 || err.code === 'FORBIDDEN_NOT_PHYSICIAN') {
        logout();
        navigate('/physician/login', { replace: true });
        return;
      }
      if (err.status === 404 || err.code === 'VISIT_NOT_FOUND') {
        setStatus('not_found');
        return;
      }
      setError(err.message || 'Failed to load patient record. Please try again.');
      setStatus('error');
    }
  }, [visitId, logout, navigate]);

  useEffect(() => {
    if (visitId) {
      fetchRecord();
    }
  }, [fetchRecord, visitId]);

  const handleSummaryUpdated = (updatedSummary) => {
    setSummary(updatedSummary);
  };

  // --- Loading state ---
  if (status === 'loading') {
    return (
      <PhysicianLayout showBackToQueue>
        <div className="flex flex-col items-center justify-center py-24 space-y-3 text-center">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <Loader2 className="w-5 h-5 text-primary animate-spin" />
          </div>
          <p className="text-sm font-semibold text-ink">Loading patient record...</p>
          <p className="text-xs text-ink-muted">Retrieving visit data, summary and documents</p>
        </div>
      </PhysicianLayout>
    );
  }

  // --- Visit not found ---
  if (status === 'not_found') {
    return (
      <PhysicianLayout showBackToQueue>
        <div className="flex flex-col items-center justify-center py-20 text-center max-w-md mx-auto space-y-4">
          <div className="w-12 h-12 rounded-full bg-base border border-border text-ink-muted flex items-center justify-center">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-ink">Visit not found</h2>
          <p className="text-xs text-ink-muted leading-relaxed">
            This visit could not be found. It may have been removed, or the link may be stale.
          </p>
          <button
            onClick={() => navigate('/physician/queue')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-primary bg-primary/5 hover:bg-primary/10 border border-primary/20 rounded-lg transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Queue
          </button>
        </div>
      </PhysicianLayout>
    );
  }

  // --- Error state ---
  if (status === 'error') {
    return (
      <PhysicianLayout showBackToQueue>
        <div className="p-4 rounded-xl bg-alert-bg border border-alert/30 text-alert flex items-center justify-between text-xs max-w-2xl mx-auto mt-8">
          <div className="flex items-center gap-2 font-medium">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={fetchRecord}
            className="inline-flex items-center gap-1 font-semibold underline cursor-pointer ml-3 hover:text-alert/80"
          >
            <RefreshCw className="w-3 h-3" />
            Retry
          </button>
        </div>
      </PhysicianLayout>
    );
  }

  // --- Success state: full record view ---
  const { visit, patient, conversation, documents, fhirBundle } = record || {};

  return (
    <PhysicianLayout showBackToQueue>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.18 }}
        // Padding-bottom to account for sticky SummaryActionBar height
        className="pb-20"
      >
        {/* 1. TOP: Patient Demographics — compact context strip */}
        <PatientDemographicsHeader patient={patient} visit={visit} />

        {/* 2. PRIMARY: Structured Summary (most visual weight) */}
        <StructuredSummaryPanel
          summary={summary}
          onSummaryUpdated={handleSummaryUpdated}
        />

        {/* 3. SECONDARY: Conversation Transcript (collapsed, red flags surfaced above fold) */}
        {conversation && (
          <ConversationTranscript conversation={conversation} />
        )}

        {/* 4. SECONDARY: Document Timeline (abnormal labs clearly flagged) */}
        <DocumentTimelinePanel documents={documents || []} />

        {/* 5. TERTIARY: FHIR Export Panel */}
        <FhirExportPanel
          fhirBundle={fhirBundle}
          patientName={patient?.name}
        />
      </motion.div>

      {/* Sticky action bar — only rendered when summary exists */}
      {summary && (
        <SummaryActionBar
          summary={summary}
          onConfirmed={() => {
            setSummary((prev) => ({ ...prev, status: 'confirmed' }));
          }}
        />
      )}
    </PhysicianLayout>
  );
};

export default PatientFullRecordPage;
