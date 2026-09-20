import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import PhysicianLayout from '../../components/physician/PhysicianLayout';
import { ArrowLeft, FileText } from 'lucide-react';

const PhysicianVisitPlaceholderPage = () => {
  const { visitId } = useParams();
  const navigate = useNavigate();

  return (
    <PhysicianLayout>
      <div className="space-y-4">
        <button
          onClick={() => navigate('/physician/queue')}
          className="inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/10 rounded-lg border border-primary/20 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Physician Queue</span>
        </button>

        <div className="bg-surface border border-border rounded-xl shadow-card p-8 text-center max-w-2xl mx-auto">
          <div className="w-12 h-12 rounded-full bg-primary/10 text-primary inline-flex items-center justify-center mb-3">
            <FileText className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-ink mb-1">Full Record View Placeholder</h2>
          <p className="text-xs text-ink-muted mb-4 font-mono">Visit ID: {visitId}</p>
          <p className="text-sm text-ink-muted leading-relaxed">
            The Full Record View for this visit will be implemented in the subsequent task. Navigation target is successfully wired and active.
          </p>
        </div>
      </div>
    </PhysicianLayout>
  );
};

export default PhysicianVisitPlaceholderPage;
