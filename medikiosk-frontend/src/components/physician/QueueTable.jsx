import React from 'react';
import { Users, AlertTriangle } from 'lucide-react';
import QueueRow from './QueueRow';

const QueueTable = ({ queue = [], onRowClick, isLoading }) => {
  const redFlagCount = queue.filter((item) => item.hasRedFlag).length;

  if (isLoading) {
    return (
      <div className="bg-surface border border-border rounded-xl shadow-card p-12 text-center">
        <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-primary/10 text-primary mb-3 animate-spin">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        </div>
        <p className="text-sm font-semibold text-ink">Loading patient queue...</p>
        <p className="text-xs text-ink-muted mt-1">Retrieving latest consultation status from OPD server</p>
      </div>
    );
  }

  if (!queue || queue.length === 0) {
    return (
      <div className="bg-surface border border-border rounded-xl shadow-card p-12 text-center">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-base text-ink-muted mb-3">
          <Users className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-semibold text-ink">No patients in queue matching these filters</h3>
        <p className="text-xs text-ink-muted mt-1 max-w-sm mx-auto">
          Try selecting a different department or status filter using the options above.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-surface border border-border rounded-xl shadow-card overflow-hidden">
      {/* Table Header Summary / Triage Banner if Red Flags Present */}
      {redFlagCount > 0 && (
        <div className="bg-alert-bg border-b border-alert/20 px-4 py-2 flex items-center justify-between text-xs">
          <div className="flex items-center space-x-2 text-alert font-semibold">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              {redFlagCount} {redFlagCount === 1 ? 'patient requires' : 'patients require'} immediate clinical triage (Red Flag Alert)
            </span>
          </div>
          <span className="text-[11px] text-alert/80 font-medium">Sorted to top of queue</span>
        </div>
      )}

      {/* Responsive Table Wrapper */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-base border-b border-border text-[11px] font-semibold text-ink-muted uppercase tracking-wider">
              <th scope="col" className="py-3 px-4">Patient Name</th>
              <th scope="col" className="py-3 px-4">Department</th>
              <th scope="col" className="py-3 px-4">Chief Complaint</th>
              <th scope="col" className="py-3 px-4">Wait Time</th>
              <th scope="col" className="py-3 px-4">Converse Status</th>
              <th scope="col" className="py-3 px-4">Summary Status</th>
              <th scope="col" className="py-3 px-4 text-right pr-5">Review</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {queue.map((visit) => (
              <QueueRow key={visit.visitId} visit={visit} onClick={onRowClick} />
            ))}
          </tbody>
        </table>
      </div>

      {/* Footer Info */}
      <div className="bg-base/50 border-t border-border px-4 py-2.5 flex items-center justify-between text-xs text-ink-muted">
        <span>Showing {queue.length} {queue.length === 1 ? 'patient' : 'patients'} in queue</span>
        <span>Click any row to open full clinical record</span>
      </div>
    </div>
  );
};

export default QueueTable;
