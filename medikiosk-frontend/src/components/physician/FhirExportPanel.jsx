import React, { useState } from 'react';
import { Download, ChevronDown, ChevronUp, Code2 } from 'lucide-react';

const FhirExportPanel = ({ fhirBundle, patientName }) => {
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  if (!fhirBundle) return null;

  const handleDownload = () => {
    try {
      const jsonStr = JSON.stringify(fhirBundle, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      const safeName = (patientName || 'patient').replace(/\s+/g, '_').toLowerCase();
      anchor.href = url;
      anchor.download = `fhir_record_${safeName}_${Date.now()}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error('[FhirExportPanel] Download failed:', e);
    }
  };

  const resourceCount = fhirBundle.entry?.length || 0;

  return (
    <div className="bg-surface border border-border rounded-xl shadow-card mb-4 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-base/40">
        <div className="flex items-center gap-2">
          <Code2 className="w-4 h-4 text-ink-muted" />
          <h2 className="text-sm font-semibold text-ink">FHIR R4 Record Export</h2>
          <span className="text-[11px] text-ink-muted">
            {resourceCount} {resourceCount === 1 ? 'resource' : 'resources'} · {fhirBundle.type || 'collection'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsPreviewOpen(!isPreviewOpen)}
            className="inline-flex items-center gap-1 text-[11px] text-ink-muted hover:text-ink cursor-pointer transition-colors"
          >
            {isPreviewOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span>{isPreviewOpen ? 'Hide' : 'Preview'}</span>
          </button>
          <button
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-primary bg-primary/5 hover:bg-primary/10 border border-primary/20 rounded-lg transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download .json</span>
          </button>
        </div>
      </div>

      {/* Optional inline preview */}
      {isPreviewOpen && (
        <div className="overflow-auto max-h-64 bg-slate-950 text-slate-100">
          <pre className="text-[10px] leading-relaxed p-4 font-mono">
            {JSON.stringify(fhirBundle, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
};

export default FhirExportPanel;
