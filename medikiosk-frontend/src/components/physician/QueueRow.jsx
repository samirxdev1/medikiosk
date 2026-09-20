import React from 'react';
import { AlertTriangle, ChevronRight, Clock, FileText, CheckCircle2, User } from 'lucide-react';

const formatWaitTime = (startedAt) => {
  if (!startedAt) return 'N/A';
  const start = new Date(startedAt);
  if (isNaN(start.getTime())) return 'N/A';
  
  const diffMs = Math.max(0, Date.now() - start.getTime());
  const diffMins = Math.floor(diffMs / (1000 * 60));
  
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} min ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours} hr ${diffMins % 60} min ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
};

const renderSummaryStatusBadge = (status) => {
  switch (status) {
    case 'confirmed':
      return (
        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
          <span>Confirmed</span>
        </span>
      );
    case 'draft':
      return (
        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
          <FileText className="w-3 h-3 text-amber-600" />
          <span>Draft Ready</span>
        </span>
      );
    case 'none':
    default:
      return (
        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
          <span>None</span>
        </span>
      );
  }
};

const renderConversationStatusBadge = (status) => {
  switch (status) {
    case 'completed':
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-teal-50 text-teal-800 border border-teal-200">
          Completed
        </span>
      );
    case 'in-progress':
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-blue-50 text-blue-800 border border-blue-200">
          In Progress
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-gray-50 text-gray-600 border border-gray-200">
          {status || 'Pending'}
        </span>
      );
  }
};

const QueueRow = ({ visit, onClick }) => {
  const isRedFlag = visit.hasRedFlag;

  return (
    <tr
      onClick={() => onClick(visit.visitId)}
      className={`group cursor-pointer transition-colors text-xs border-b border-border ${
        isRedFlag
          ? 'bg-alert-bg/40 hover:bg-alert-bg/70 border-l-4 border-l-alert'
          : 'hover:bg-base/70 bg-surface'
      }`}
    >
      {/* Patient Name & Red Flag Indicator */}
      <td className="py-3 px-4 font-semibold text-ink whitespace-nowrap">
        <div className="flex items-center space-x-2">
          <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
            isRedFlag ? 'bg-alert/10 text-alert' : 'bg-primary/10 text-primary'
          }`}>
            <User className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="flex items-center space-x-1.5">
              <span className="font-semibold text-ink group-hover:text-primary transition-colors">
                {visit.patientName || 'Unknown Patient'}
              </span>
              {isRedFlag && (
                <span className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded bg-alert text-white text-[10px] font-bold tracking-wider uppercase shadow-xs">
                  <AlertTriangle className="w-3 h-3" />
                  <span>RED FLAG</span>
                </span>
              )}
            </div>
            <span className="text-[11px] font-normal text-ink-muted font-mono">
              ID: {visit.patientId ? visit.patientId.slice(-6) : 'N/A'}
            </span>
          </div>
        </div>
      </td>

      {/* Department */}
      <td className="py-3 px-4 text-ink-muted whitespace-nowrap capitalize font-medium">
        {visit.department || 'General Medicine'}
      </td>

      {/* Chief Complaint */}
      <td className="py-3 px-4 text-ink max-w-xs truncate font-medium">
        {visit.chiefComplaint || <span className="italic text-ink-muted/70">Not recorded</span>}
      </td>

      {/* Wait Time */}
      <td className="py-3 px-4 whitespace-nowrap">
        <div className="flex items-center space-x-1 text-ink-muted font-medium">
          <Clock className="w-3.5 h-3.5 text-ink-muted/70" />
          <span>{formatWaitTime(visit.startedAt)}</span>
        </div>
      </td>

      {/* Conversation Status */}
      <td className="py-3 px-4 whitespace-nowrap">
        {renderConversationStatusBadge(visit.conversationStatus)}
      </td>

      {/* Summary Status */}
      <td className="py-3 px-4 whitespace-nowrap">
        {renderSummaryStatusBadge(visit.summaryStatus)}
      </td>

      {/* Action / Arrow */}
      <td className="py-3 px-4 text-right whitespace-nowrap pr-5">
        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full text-ink-muted group-hover:text-primary group-hover:bg-primary/10 transition-all">
          <ChevronRight className="w-4 h-4" />
        </span>
      </td>
    </tr>
  );
};

export default QueueRow;
