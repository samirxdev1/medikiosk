import React from 'react';
import { User, Calendar, Activity, Building2, Clock } from 'lucide-react';

const calculateAge = (dateOfBirth) => {
  if (!dateOfBirth) return null;
  const dob = new Date(dateOfBirth);
  if (isNaN(dob.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age;
};

const formatDate = (dateStr) => {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;
  return d.toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true
  });
};

const GENDER_LABELS = { M: 'Male', F: 'Female', O: 'Other' };

const VisitStatusBadge = ({ status }) => {
  const styles = {
    completed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    'in-progress': 'bg-blue-50 text-blue-800 border-blue-200',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold border capitalize ${styles[status] || 'bg-slate-50 text-slate-700 border-slate-200'}`}>
      {status || 'Unknown'}
    </span>
  );
};

const PatientDemographicsHeader = ({ patient, visit }) => {
  const age = calculateAge(patient?.dateOfBirth);

  const meta = [
    age !== null && `${age} yr`,
    patient?.gender && GENDER_LABELS[patient.gender],
    patient?.abhaNumber && `ABHA: ${patient.abhaNumber}`,
  ].filter(Boolean);

  return (
    <div className="bg-surface border border-border rounded-xl shadow-card px-4 py-3 mb-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Left: Patient identity */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <User className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base font-bold text-ink leading-tight">
                {patient?.name || 'Unknown Patient'}
              </h1>
              {meta.length > 0 && (
                <span className="text-xs text-ink-muted">
                  {meta.join(' · ')}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
              {visit?.department && (
                <span className="inline-flex items-center gap-1 text-[11px] text-ink-muted">
                  <Building2 className="w-3 h-3" />
                  <span className="capitalize">{visit.department}</span>
                </span>
              )}
              {visit?.startedAt && (
                <span className="inline-flex items-center gap-1 text-[11px] text-ink-muted">
                  <Clock className="w-3 h-3" />
                  <span>{formatDate(visit.startedAt)}</span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right: Visit status */}
        <div className="flex items-center gap-2 sm:self-center">
          {visit?.status && <VisitStatusBadge status={visit.status} />}
          <span className="text-[11px] text-ink-muted font-mono hidden sm:inline">
            Visit: {visit?.visitId ? visit.visitId.slice(-8) : 'N/A'}
          </span>
        </div>
      </div>
    </div>
  );
};

export default PatientDemographicsHeader;
