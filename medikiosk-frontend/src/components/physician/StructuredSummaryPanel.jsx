import React, { useState } from 'react';
import { Pencil, Check, X, Loader2, AlertCircle, BadgeCheck } from 'lucide-react';
import { editSummary } from '../../services/physicianService';

// Ordered field definitions for structured display
const SUMMARY_FIELDS = [
  { key: 'chiefComplaint',           label: 'Chief Complaint' },
  { key: 'hpi',                      label: 'History of Present Illness (HPI)' },
  { key: 'pastMedicalSurgical',      label: 'Past Medical & Surgical History' },
  { key: 'drugAllergy',              label: 'Drug Allergies' },
  { key: 'family',                   label: 'Family History' },
  { key: 'personal',                 label: 'Personal / Social History' },
  { key: 'reviewOfSystems',          label: 'Review of Systems' },
  { key: 'priorInvestigationsSummary', label: 'Prior Investigations Summary' },
];

const AYUSH_FIELD = { key: 'ayushAssessment', label: 'AYUSH / Dashavidha Pariksha Assessment' };

// Single inline-editable field row
const EditableField = ({ fieldKey, label, value, summaryId, onSaved }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(value || '');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);

  const handleEdit = () => {
    setDraft(value || '');
    setSaveError(null);
    setIsEditing(true);
  };

  const handleCancel = () => {
    setIsEditing(false);
    setSaveError(null);
  };

  const handleSave = async () => {
    if (draft === (value || '')) {
      setIsEditing(false);
      return;
    }
    setIsSaving(true);
    setSaveError(null);
    try {
      // Partial update: ONLY this one field per API docs
      const result = await editSummary(summaryId, { [fieldKey]: draft });
      onSaved(result.structuredSummary);
      setIsEditing(false);
    } catch (err) {
      setSaveError(err.message || 'Save failed. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="group border-b border-border/60 last:border-0 py-3">
      {/* Field label + edit toggle */}
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[11px] font-semibold text-ink-muted uppercase tracking-wider">{label}</span>
        {!isEditing && (
          <button
            onClick={handleEdit}
            className="opacity-0 group-hover:opacity-100 inline-flex items-center gap-1 text-[11px] text-primary hover:text-primary-dark cursor-pointer transition-opacity"
            title={`Edit ${label}`}
          >
            <Pencil className="w-3 h-3" />
            <span>Edit</span>
          </button>
        )}
      </div>

      {/* Content: read or edit */}
      {isEditing ? (
        <div className="space-y-2">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={Math.max(3, Math.ceil((draft.length || 80) / 80))}
            className="w-full text-xs text-ink bg-base border border-primary/30 rounded-lg px-3 py-2 resize-y focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors leading-relaxed"
            autoFocus
          />
          {saveError && (
            <div className="flex items-start gap-1.5 text-[11px] text-alert">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{saveError}</span>
            </div>
          )}
          <div className="flex items-center gap-2">
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-white bg-primary hover:bg-primary-dark rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
            >
              {isSaving ? (
                <><Loader2 className="w-3 h-3 animate-spin" /><span>Saving...</span></>
              ) : (
                <><Check className="w-3 h-3" /><span>Save</span></>
              )}
            </button>
            <button
              onClick={handleCancel}
              disabled={isSaving}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-ink-muted hover:text-ink rounded-lg border border-border hover:border-ink/20 transition-colors cursor-pointer disabled:opacity-60"
            >
              <X className="w-3 h-3" />
              <span>Cancel</span>
            </button>
          </div>
        </div>
      ) : (
        <p className="text-xs text-ink leading-relaxed whitespace-pre-wrap">
          {value || <span className="italic text-ink-muted/70">Not recorded</span>}
        </p>
      )}
    </div>
  );
};

// Main panel
const StructuredSummaryPanel = ({ summary, onSummaryUpdated }) => {
  const [localSummary, setLocalSummary] = useState(summary);

  // Keep in sync if parent refetches
  React.useEffect(() => {
    setLocalSummary(summary);
  }, [summary]);

  if (!localSummary) {
    return (
      <div className="bg-surface border border-border rounded-xl shadow-card p-6 mb-4">
        <div className="flex items-center gap-2 mb-4">
          <h2 className="text-sm font-bold text-ink">Structured Clinical Summary</h2>
        </div>
        <div className="flex items-start gap-3 p-4 rounded-lg bg-base border border-border text-xs text-ink-muted">
          <AlertCircle className="w-4 h-4 text-ink-muted/60 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-ink text-[13px] mb-1">Summary not yet available</p>
            <p>This visit's conversation may still be in progress, or summary generation hasn't been triggered yet. Edit and confirm actions are unavailable until a summary exists.</p>
          </div>
        </div>
      </div>
    );
  }

  const structured = localSummary.structuredSummary || {};
  const isEdited = localSummary.editedByPhysician;
  const summaryId = localSummary.summaryId || localSummary._id;

  const handleFieldSaved = (updatedStructured) => {
    const updated = { ...localSummary, structuredSummary: updatedStructured, editedByPhysician: true };
    setLocalSummary(updated);
    if (onSummaryUpdated) onSummaryUpdated(updated);
  };

  const allFields = [...SUMMARY_FIELDS];
  if (structured.ayushAssessment != null) {
    allFields.push(AYUSH_FIELD);
  }

  return (
    <div className="bg-surface border border-border rounded-xl shadow-card mb-4 overflow-hidden">
      {/* Panel header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-base/40">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-bold text-ink">Structured Clinical Summary</h2>
          {isEdited && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-primary/10 text-primary border border-primary/20">
              <BadgeCheck className="w-3 h-3" />
              Physician-edited
            </span>
          )}
        </div>
        <span className="text-[11px] text-ink-muted">Hover any field to edit</span>
      </div>

      {/* Fields */}
      <div className="px-4 divide-y divide-border/0">
        {allFields.map((field) => (
          <EditableField
            key={field.key}
            fieldKey={field.key}
            label={field.label}
            value={structured[field.key] || ''}
            summaryId={summaryId}
            onSaved={handleFieldSaved}
          />
        ))}
      </div>
    </div>
  );
};

export default StructuredSummaryPanel;
