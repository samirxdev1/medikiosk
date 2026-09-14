import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { LogOut, RefreshCw } from 'lucide-react';
import Button from './Button';

const LogoutConfirmModal = ({ isOpen, onConfirm, onCancel, loading = false }) => {
  const { t } = useTranslation();

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/50 backdrop-blur-xs select-none">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="w-full max-w-md bg-surface p-8 rounded-2xl border-2 border-border shadow-elevated text-center space-y-6"
        >
          <div className="w-16 h-16 bg-alert-bg rounded-full flex items-center justify-center mx-auto text-alert">
            <LogOut className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <h3 className="text-h2 font-semibold text-ink">
              {t('auth.logoutConfirmTitle', 'End this session?')}
            </h3>
            <p className="text-body text-ink-muted">
              {t(
                'auth.logoutConfirmDesc',
                'Are you sure you want to end your session? Your session will close and the kiosk will reset for the next patient.'
              )}
            </p>
          </div>

          <div className="flex flex-col gap-3 pt-2">
            <Button
              variant="destructive"
              size="compact"
              icon={loading ? RefreshCw : LogOut}
              onClick={onConfirm}
              disabled={loading}
              className={loading ? 'animate-pulse' : ''}
            >
              {loading
                ? t('auth.loggingOut', 'Ending session...')
                : t('auth.confirmLogout', 'Yes, End Session')}
            </Button>
            <Button
              variant="secondary"
              size="compact"
              onClick={onCancel}
              disabled={loading}
            >
              {t('auth.cancelLogout', 'No, Continue Visit')}
            </Button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default LogoutConfirmModal;
