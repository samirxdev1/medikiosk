import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion, AnimatePresence } from 'framer-motion';
import { AlertCircle, RefreshCw, ArrowLeft, KeyRound } from 'lucide-react';
import Button from '../common/Button';
import { verifyAbhaOtp, initAbha, verifyAadhaarOtp, initAadhaar } from '../../services/authService';
import { useAuth } from '../../context/AuthContext';
import { usePatient } from '../../context/PatientContext';

const OtpVerification = ({
  authType = 'abha',
  identifier,
  abhaNumber,
  initialTxnId,
  onSuccess,
  onBack,
}) => {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const { login } = useAuth();
  const { setPatient } = usePatient();

  const idValue = identifier || abhaNumber;

  const [otp, setOtp] = useState(new Array(6).fill(''));
  const [txnId, setTxnId] = useState(initialTxnId);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isExpired, setIsExpired] = useState(false);

  const [cooldown, setCooldown] = useState(30);

  const inputRefs = useRef([]);
  const resendBtnRef = useRef(null);

  useEffect(() => {
    if (cooldown > 0) {
      const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [cooldown]);

  // Focus first input on mount
  useEffect(() => {
    if (inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }
  }, []);

  const handleChange = (element, index) => {
    if (isNaN(element.value)) return;

    setErrorMsg('');
    const newOtp = [...otp];
    newOtp[index] = element.value;
    setOtp(newOtp);

    // Auto-advance
    if (element.value !== '' && index < 5) {
      inputRefs.current[index + 1].focus();
    }

    // Auto-submit if all filled
    if (newOtp.every((val) => val !== '') && !isExpired) {
      handleSubmit(newOtp.join(''));
    }
  };

  const handleKeyDown = (e, index) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1].focus();
    }
  };

  const clearOtp = () => {
    setOtp(new Array(6).fill(''));
    if (inputRefs.current[0]) inputRefs.current[0].focus();
  };

  const handleSubmit = async (otpValue) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const verifyFn = authType === 'aadhaar' ? verifyAadhaarOtp : verifyAbhaOtp;
      const response = await verifyFn(txnId, otpValue);
      if (response && response.data) {
        login(response.data.token);
        setPatient(response.data.patient);
        onSuccess();
      }
    } catch (err) {
      if (err.status === 401) {
        setErrorMsg(t('auth.wrongOtp', "That code didn't match. Please try again."));
        clearOtp();
      } else if (err.status === 410 || err.status === 400) {
        setIsExpired(true);
        setErrorMsg(t('auth.expiredOtp', 'This code has expired. Please request a new one.'));
        if (resendBtnRef.current) resendBtnRef.current.focus();
      } else {
        setErrorMsg(t('auth.networkError', 'Connection issue — please try again.'));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setLoading(true);
    setErrorMsg('');
    setIsExpired(false);
    try {
      const initFn = authType === 'aadhaar' ? initAadhaar : initAbha;
      const response = await initFn(idValue);
      if (response && response.data && response.data.txnId) {
        setTxnId(response.data.txnId);
        setCooldown(30);
        clearOtp();
      }
    } catch (err) {
      setErrorMsg(t('auth.networkError', 'Connection issue — please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const handleFillDemoOtp = () => {
    const demoOtp = ['1', '2', '3', '4', '5', '6'];
    setOtp(demoOtp);
    setErrorMsg('');
    handleSubmit('123456');
  };

  const sentToText =
    authType === 'aadhaar'
      ? t('auth.otpSentToAadhaar', 'Sent to the mobile number linked with your Aadhaar.')
      : t('auth.otpSentTo', 'Sent to the mobile number linked with your ABHA.');

  return (
    <motion.div
      initial={{ opacity: 0, x: prefersReducedMotion ? 0 : 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: prefersReducedMotion ? 0 : -20 }}
      transition={{ duration: 0.3, ease: 'easeInOut' }}
      className="w-full max-w-[640px] flex flex-col items-center mx-auto"
    >
      <div className="w-full flex items-center justify-between mb-6">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-2 text-ink-muted hover:text-ink font-medium text-body transition-colors py-2 px-1 focus:outline-none focus:ring-2 focus:ring-primary rounded-lg"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>{t('auth.back', 'Back')}</span>
          </button>
        )}
      </div>

      <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-4 shadow-sm">
        <KeyRound className="w-8 h-8" />
      </div>

      <h2 className="text-h2 font-semibold text-ink mb-2 text-center">
        {t('auth.otpPrompt', 'Enter the 6-digit code')}
      </h2>
      <p className="text-body text-ink-muted text-center mb-3">{sentToText}</p>

      {/* Demo OTP Quick-Fill Button */}
      <button
        type="button"
        onClick={handleFillDemoOtp}
        className="mb-6 px-4 py-2 bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 rounded-full text-caption font-semibold transition-all flex items-center gap-2 shadow-sm"
      >
        <span>🔑 Demo OTP: 123456 (Tap to Auto-Fill)</span>
      </button>

      <div className="w-full flex justify-center gap-3 sm:gap-4 mb-6">
        {otp.map((data, index) => {
          return (
            <motion.input
              key={index}
              initial={prefersReducedMotion ? {} : { opacity: 0, y: 10 }}
              animate={prefersReducedMotion ? {} : { opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05, duration: 0.2 }}
              type="text"
              name="otp"
              maxLength="1"
              disabled={loading || isExpired}
              ref={(el) => (inputRefs.current[index] = el)}
              value={data}
              onChange={(e) => handleChange(e.target, index)}
              onFocus={(e) => e.target.select()}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={`w-12 h-16 sm:w-16 sm:h-20 text-center text-[28px] font-semibold rounded-xl border-2 shadow-sm transition-colors focus:outline-none focus:ring-4 focus:ring-primary/20 ${
                errorMsg
                  ? 'border-alert focus:border-alert text-alert bg-alert-bg/30'
                  : 'border-border focus:border-primary text-ink bg-surface'
              } disabled:opacity-50`}
            />
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {errorMsg && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0, x: [-2, 2, -2, 2, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="flex items-center justify-center mb-6 text-alert gap-2"
          >
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span className="text-body font-medium">{errorMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-8">
        <Button
          type="button"
          variant="secondary"
          size="compact"
          icon={loading ? RefreshCw : undefined}
          disabled={cooldown > 0 || loading}
          onClick={handleResend}
          fullWidth={false}
          className={loading ? 'animate-pulse' : ''}
          ref={resendBtnRef}
        >
          {cooldown > 0
            ? `${t('auth.resendOtp', 'Resend OTP in')} ${cooldown}s`
            : t('auth.resendOtpNow', 'Resend OTP')}
        </Button>
      </div>
    </motion.div>
  );
};

export default OtpVerification;

