import React from 'react';
import { useNavigate } from 'react-router-dom';
import { usePhysicianAuth } from '../../context/PhysicianAuthContext';
import { LogOut, Stethoscope, User, ChevronLeft } from 'lucide-react';

const PhysicianLayout = ({ children, showBackToQueue = false }) => {
  const { physician, logout } = usePhysicianAuth();
  const navigate = useNavigate();

  const hospitalName = import.meta.env.VITE_HOSPITAL_NAME || 'City Care Hospital';

  const handleLogout = () => {
    logout();
    navigate('/physician/login', { replace: true });
  };

  const handleBackToQueue = () => {
    navigate('/physician/queue');
  };

  return (
    <div className="min-h-screen bg-base text-ink flex flex-col font-sans">
      {/* Header */}
      <header className="bg-surface border-b border-border shadow-card sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-3">
          {/* Left: Back to Queue (contextual) + Hospital Brand */}
          <div className="flex items-center gap-3 min-w-0">
            {showBackToQueue && (
              <button
                onClick={handleBackToQueue}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-primary hover:bg-primary/10 rounded-lg border border-primary/25 hover:border-primary/50 transition-colors cursor-pointer shrink-0"
                title="Return to Patient Queue"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Queue</span>
              </button>
            )}

            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-primary text-white flex items-center justify-center shrink-0">
                <Stethoscope className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-ink tracking-tight truncate">{hospitalName}</span>
                  <span className="text-[11px] text-ink-muted px-1.5 py-0.5 rounded bg-base font-mono border border-border shrink-0 hidden sm:inline">
                    Consultation Hub
                  </span>
                </div>
                <p className="text-[11px] text-ink-muted hidden sm:block">Physician Queue &amp; Clinical Workspace</p>
              </div>
            </div>
          </div>

          {/* Right: User Info & Actions */}
          {physician && (
            <div className="flex items-center gap-3 shrink-0">
              <div className="hidden md:flex items-center gap-2.5 bg-base px-3 py-1.5 rounded-lg border border-border">
                <div className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                  <User className="w-3.5 h-3.5" />
                </div>
                <div className="text-left">
                  <p className="text-xs font-semibold text-ink leading-tight">{physician.name || 'Physician'}</p>
                  <p className="text-[11px] text-ink-muted leading-tight capitalize">
                    {physician.department === 'all' ? 'All OPD Departments' : physician.department || 'Staff'}
                  </p>
                </div>
              </div>

              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:text-alert hover:bg-alert-bg/50 rounded-lg border border-border hover:border-alert/30 transition-colors cursor-pointer"
                title="Logout from Physician Session"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5">
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-surface border-t border-border py-2.5 px-4 text-center text-[11px] text-ink-muted">
        MediKiosk Clinical Station — Staff Device Interface
      </footer>
    </div>
  );
};

export default PhysicianLayout;
