import React, { useState } from 'react';
import { FileText, ChevronDown, ChevronUp, AlertTriangle, Pill, FlaskConical, Stethoscope } from 'lucide-react';

const TYPE_LABELS = {
  'lab-report': 'Lab Report',
  'prescription': 'Prescription',
  'discharge-summary': 'Discharge Summary',
};

const formatDocDate = (dateStr) => {
  if (!dateStr) return 'Unknown date';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return 'Unknown date';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

// Lab value row — EXPLICITLY surfaces isAbnormal (opposite of patient-facing DocumentUploadPage which suppresses this)
const LabValueRow = ({ lab }) => {
  const isAbnormal = lab.isAbnormal;
  const hasNote = lab.note && lab.note.trim();

  return (
    <div className={`flex items-start justify-between py-1.5 px-2 rounded-lg text-[11px] ${
      isAbnormal === true
        ? 'bg-alert-bg/60 border border-alert/20'
        : 'bg-base/50'
    }`}>
      <div className="flex items-start gap-2">
        {isAbnormal === true && (
          <AlertTriangle className="w-3.5 h-3.5 text-alert shrink-0 mt-0.5" />
        )}
        <div>
          <span className="font-semibold text-ink">{lab.testName || 'Unknown Test'}</span>
          {lab.value && (
            <span className="ml-1.5 text-ink-muted">
              {lab.value}{lab.unit ? ` ${lab.unit}` : ''}
            </span>
          )}
          {lab.referenceRange && (
            <span className="ml-1.5 text-ink-muted/70">(ref: {lab.referenceRange})</span>
          )}
          {hasNote && (
            <p className="text-ink-muted/80 mt-0.5 italic">{lab.note}</p>
          )}
          {isAbnormal === null && (
            <p className="text-ink-muted/70 mt-0.5 italic text-[10px]">No reference range available — cannot flag</p>
          )}
        </div>
      </div>
      {isAbnormal === true && (
        <span className="ml-2 shrink-0 px-1.5 py-0.5 rounded bg-alert text-white text-[10px] font-bold uppercase tracking-wide">
          Abnormal
        </span>
      )}
    </div>
  );
};

// Single document card with expandable entities
const DocumentCard = ({ doc }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!doc) return null;

  const entities = doc.extractedEntities || {};
  const hasEntities = (entities.diagnoses?.length > 0) ||
                      (entities.medications?.length > 0) ||
                      (entities.labValues?.length > 0);

  const abnormalCount = (entities.labValues || []).filter(l => l.isAbnormal === true).length;

  return (
    <div className="border border-border rounded-lg overflow-hidden">
      {/* Document header row */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between px-3 py-2.5 bg-base/40 hover:bg-base/80 transition-colors text-left cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          <FileText className="w-4 h-4 text-ink-muted shrink-0" />
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold text-ink truncate max-w-[200px]">
                {doc.fileName || 'Untitled Document'}
              </span>
              <span className="text-[11px] text-ink-muted bg-surface border border-border px-1.5 py-0.5 rounded capitalize">
                {TYPE_LABELS[doc.type] || doc.type || 'Document'}
              </span>
              {abnormalCount > 0 && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-alert bg-alert-bg border border-alert/20 px-1.5 py-0.5 rounded">
                  <AlertTriangle className="w-3 h-3" />
                  {abnormalCount} abnormal
                </span>
              )}
            </div>
            <p className="text-[11px] text-ink-muted mt-0.5">
              {formatDocDate(doc.documentDate || doc.uploadedAt)}
            </p>
          </div>
        </div>
        <div className="text-ink-muted shrink-0 ml-2">
          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </button>

      {/* Extracted entities — expanded view */}
      {isExpanded && (
        <div className="px-3 py-3 bg-surface space-y-3 border-t border-border">
          {!hasEntities && (
            <p className="text-xs text-ink-muted italic">No extracted entities available for this document.</p>
          )}

          {/* Diagnoses */}
          {entities.diagnoses?.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 mb-1.5">
                <Stethoscope className="w-3.5 h-3.5 text-ink-muted" />
                <span className="text-[11px] font-bold text-ink-muted uppercase tracking-wide">Diagnoses</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {entities.diagnoses.map((d, i) => (
                  <span key={i} className="px-2 py-0.5 rounded bg-base border border-border text-[11px] text-ink font-medium">
                    {d}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Medications */}
          {entities.medications?.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 mb-1.5">
                <Pill className="w-3.5 h-3.5 text-ink-muted" />
                <span className="text-[11px] font-bold text-ink-muted uppercase tracking-wide">Medications</span>
              </div>
              <div className="space-y-1">
                {entities.medications.map((med, i) => (
                  <div key={i} className="text-[11px] text-ink px-2 py-1 rounded bg-base border border-border">
                    <span className="font-semibold">{med.name}</span>
                    {med.dosage && <span className="text-ink-muted ml-1.5">{med.dosage}</span>}
                    {med.frequency && <span className="text-ink-muted"> · {med.frequency}</span>}
                    {med.duration && <span className="text-ink-muted"> · {med.duration}</span>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Lab Values — PHYSICIAN VIEW: abnormal values CLEARLY surfaced */}
          {entities.labValues?.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 mb-1.5">
                <FlaskConical className="w-3.5 h-3.5 text-ink-muted" />
                <span className="text-[11px] font-bold text-ink-muted uppercase tracking-wide">Lab Values</span>
                {abnormalCount > 0 && (
                  <span className="text-[11px] text-alert font-semibold">
                    — {abnormalCount} abnormal
                  </span>
                )}
              </div>
              <div className="space-y-1">
                {entities.labValues.map((lab, i) => (
                  <LabValueRow key={i} lab={lab} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const DocumentTimelinePanel = ({ documents }) => {
  if (!documents || documents.length === 0) {
    return (
      <div className="bg-surface border border-border rounded-xl shadow-card px-4 py-5 mb-4">
        <h2 className="text-sm font-bold text-ink mb-3">Document Timeline</h2>
        <p className="text-xs text-ink-muted italic">No documents uploaded for this visit.</p>
      </div>
    );
  }

  const totalAbnormal = documents.reduce((acc, doc) => {
    return acc + ((doc.extractedEntities?.labValues || []).filter(l => l.isAbnormal === true).length);
  }, 0);

  return (
    <div className="bg-surface border border-border rounded-xl shadow-card mb-4 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-base/40">
        <h2 className="text-sm font-bold text-ink">
          Document Timeline
          <span className="ml-1.5 text-[11px] font-normal text-ink-muted">({documents.length})</span>
        </h2>
        {totalAbnormal > 0 && (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-alert bg-alert-bg border border-alert/20 px-2 py-0.5 rounded-full">
            <AlertTriangle className="w-3 h-3" />
            {totalAbnormal} abnormal lab {totalAbnormal === 1 ? 'value' : 'values'} across documents
          </span>
        )}
      </div>
      <div className="px-4 py-3 space-y-2">
        {documents.map((doc, i) => {
          try {
            return <DocumentCard key={doc.documentId || i} doc={doc} />;
          } catch (e) {
            console.warn('[DocumentTimelinePanel] Malformed document skipped:', e);
            return null;
          }
        })}
      </div>
    </div>
  );
};

export default DocumentTimelinePanel;
