import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion, AnimatePresence } from 'framer-motion';
import { Stethoscope, Leaf, AlertCircle, ArrowRight, RefreshCw, X, Building2 } from 'lucide-react';
import Button from '../common/Button';
import { getDepartments, startVisit } from '../../services/authService';
import { usePatient } from '../../context/PatientContext';
import { useVisit } from '../../context/VisitContext';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

const DepartmentSelector = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const { patient, clearPatient } = usePatient();
  const { setVisit } = useVisit();
  const { logout } = useAuth();
  const { selectedLanguage } = useLanguage();

  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  
  const [selectedCode, setSelectedCode] = useState(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const hospitalName = import.meta.env.VITE_HOSPITAL_NAME || 'Hospital';
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const formatDeptName = (dept) => {
    if (!dept || !dept.name) return dept?.code || '';
    if (typeof dept.name === 'string') return dept.name;
    if (typeof dept.name === 'object') {
      return dept.name[selectedLanguage] || dept.name.en || Object.values(dept.name)[0] || dept.code || '';
    }
    return String(dept.name);
  };

  const loadDepartments = async () => {
    setLoading(true);
    setFetchError('');
    try {
      const response = await getDepartments();
      if (response && response.data && response.data.departments) {
        setDepartments(response.data.departments);
      } else {
        setDepartments([]);
      }
    } catch (err) {
      setFetchError(t('auth.deptFetchError', 'Unable to load departments. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDepartments();
  }, []);

  const handleStartVisit = async () => {
    if (!selectedCode || !patient) return;
    setSubmitting(true);
    setSubmitError('');

    try {
      const response = await startVisit(patient.id, selectedCode);
      if (response && response.data) {
        setVisit(response.data.visitId, response.data.department);
        navigate('/conversation');
      }
    } catch (err) {
      if (err.status === 404) {
        setSubmitError(t('auth.patientNotFound', 'Something went wrong, please start over.'));
        setTimeout(() => {
          logout();
          clearPatient();
          navigate('/');
        }, 3000);
      } else {
        setSubmitError(t('auth.networkError', 'Connection issue — please try again.'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const allopathic = departments.filter((d) => !d.isAyush);
  const ayush = departments.filter((d) => d.isAyush);

  return (
    <motion.div
      initial={{ opacity: 0, x: prefersReducedMotion ? 0 : 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: prefersReducedMotion ? 0 : -20 }}
      transition={{ duration: 0.3, ease: 'easeInOut' }}
      className="w-full flex flex-col items-center"
    >
      {!isConfirming ? (
        <>
          <h2 className="text-h2 font-semibold text-ink mb-2 text-center">
            {t('auth.deptSelectTitle', 'Which department are you visiting?')}
          </h2>
          <p className="text-body text-ink-muted text-center mb-8">
            {t('auth.deptSelectSubtext', 'Select the specialty for your consultation today.')}
          </p>

          {loading ? (
            <div className="w-full max-w-[800px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-24 rounded-xl bg-border/40 animate-pulse border-2 border-border" />
              ))}
            </div>
          ) : fetchError ? (
            <div className="w-full max-w-[560px] p-6 bg-surface border-2 border-border rounded-xl shadow-card flex flex-col items-center text-center">
              <AlertCircle className="w-8 h-8 text-alert mb-4" />
              <p className="text-body font-medium text-ink mb-6">{fetchError}</p>
              <Button variant="secondary" size="compact" onClick={loadDepartments} icon={RefreshCw} fullWidth={false}>
                {t('auth.retryButton', 'Try Again')}
              </Button>
            </div>
          ) : departments.length === 0 ? (
            <div className="w-full max-w-[560px] p-6 bg-surface border-2 border-border rounded-xl shadow-card text-center">
              <p className="text-body font-medium text-ink-muted">
                {t('auth.noDepartments', 'No departments available at the moment. Please consult the reception.')}
              </p>
            </div>
          ) : (
            <div className="w-full max-w-[800px] flex flex-col gap-8">
              {/* General Departments */}
              {allopathic.length > 0 && (
                <div className="w-full">
                  <h3 className="text-body font-semibold text-ink uppercase tracking-wider mb-4 border-b border-border pb-2">
                    {t('auth.generalDepts', 'General Departments')}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {allopathic.map((dept, i) => (
                      <motion.button
                        key={dept.code}
                        initial={prefersReducedMotion ? {} : { opacity: 0, y: 10 }}
                        animate={prefersReducedMotion ? {} : { opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.05, duration: 0.2 }}
                        whileTap={prefersReducedMotion ? {} : { scale: 0.96 }}
                        onClick={() => { setSelectedCode(dept.code); setIsConfirming(true); }}
                        className={`min-h-[96px] p-4 flex items-center gap-4 text-left rounded-xl border-2 transition-all focus:outline-none focus:ring-4 focus:ring-primary/20 border-border bg-surface hover:border-primary/40 text-ink shadow-sm`}
                      >
                        <div className="p-3 rounded-lg bg-surface border border-border text-ink-muted">
                          <Stethoscope className="w-6 h-6" />
                        </div>
                        <span className="font-medium text-body leading-tight flex-1">
                          {formatDeptName(dept)}
                        </span>
                      </motion.button>
                    ))}
                  </div>
                </div>
              )}

              {/* AYUSH Departments */}
              {ayush.length > 0 && (
                <div className="w-full">
                  <h3 className="text-body font-semibold text-ink uppercase tracking-wider mb-4 border-b border-border pb-2">
                    {t('auth.ayushDepts', 'Ayurveda & AYUSH')}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {ayush.map((dept, i) => (
                      <motion.button
                        key={dept.code}
                        initial={prefersReducedMotion ? {} : { opacity: 0, y: 10 }}
                        animate={prefersReducedMotion ? {} : { opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.05, duration: 0.2 }}
                        whileTap={prefersReducedMotion ? {} : { scale: 0.96 }}
                        onClick={() => { setSelectedCode(dept.code); setIsConfirming(true); }}
                        className={`min-h-[96px] p-4 flex items-center gap-4 text-left rounded-xl border-2 transition-all focus:outline-none focus:ring-4 focus:ring-primary/20 border-border bg-surface hover:border-success/40 text-ink shadow-sm`}
                      >
                        <div className="p-3 rounded-lg bg-surface border border-border text-ink-muted">
                          <Leaf className="w-6 h-6" />
                        </div>
                        <span className="font-medium text-body leading-tight flex-1">
                          {formatDeptName(dept)}
                        </span>
                      </motion.button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-[560px] p-8 bg-surface border-2 border-primary/20 rounded-2xl shadow-card flex flex-col items-center"
        >
          <Building2 className="w-12 h-12 text-primary mb-4" />
          <h2 className="text-h2 font-semibold text-ink text-center mb-2">
            {t('auth.confirmVisitTitle', 'Confirm Visit')}
          </h2>
          <p className="text-body text-ink-muted text-center mb-6">
            {t('auth.confirmVisitSubtext', 'You are creating a visit for:')}
          </p>
          
          <div className="w-full bg-base rounded-xl p-6 border border-border mb-8 text-center">
            <p className="text-lg font-bold text-primary mb-1">
              {formatDeptName(departments.find(d => d.code === selectedCode))}
            </p>
            <p className="text-body text-ink-muted">
              {t('auth.atHospital', 'at')} {hospitalName}
            </p>
          </div>

          <div className="w-full flex flex-col gap-4">
            <Button
              variant="primary"
              size="kiosk"
              icon={submitting ? RefreshCw : ArrowRight}
              disabled={submitting}
              onClick={handleStartVisit}
              className={submitting ? 'animate-pulse' : ''}
              fullWidth
            >
              {submitting ? t('auth.startingVisit', 'Preparing your session...') : t('auth.confirmDept', 'Confirm & Continue')}
            </Button>
            <Button
              variant="secondary"
              size="large"
              icon={X}
              disabled={submitting}
              onClick={() => { setIsConfirming(false); setSelectedCode(null); }}
              fullWidth
            >
              {t('auth.cancel', 'Go Back')}
            </Button>
          </div>

          <AnimatePresence mode="wait">
            {submitError && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex items-center justify-center mt-6 text-alert gap-2 w-full"
              >
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span className="text-body font-medium">{submitError}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </motion.div>
  );
};

export default DepartmentSelector;