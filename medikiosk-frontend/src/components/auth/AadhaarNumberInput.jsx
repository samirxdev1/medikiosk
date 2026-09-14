import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion, AnimatePresence } from 'framer-motion';
import { AlertCircle, ArrowRight, ArrowLeft, ShieldCheck, RefreshCw } from 'lucide-react';
import Button from '../common/Button';
import { initAadhaar } from '../../services/authService';

const AadhaarNumberInput = ({ onSuccess, onBack }) => {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const [loading, setLoading] = useState(false);
  const [networkError, setNetworkError] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({
    defaultValues: {
      aadhaarNumber: '',
    },
  });

  const formatAadhaarNumber = (val) => {
    const raw = val.replace(/\D/g, '').substring(0, 12);
    let formatted = '';
    if (raw.length > 0) formatted += raw.substring(0, 4);
    if (raw.length > 4) formatted += ' ' + raw.substring(4, 8);
    if (raw.length > 8) formatted += ' ' + raw.substring(8, 12);
    return formatted;
  };

  const handleInputChange = (e) => {
    const formatted = formatAadhaarNumber(e.target.value);
    setValue('aadhaarNumber', formatted, { shouldValidate: true });
  };

  const onSubmit = async (data) => {
    setLoading(true);
    setNetworkError(false);
    try {
      const response = await initAadhaar(data.aadhaarNumber);
      if (response && response.data && response.data.txnId) {
        onSuccess(response.data.txnId, data.aadhaarNumber);
      }
    } catch (err) {
      if (err.status === 400) {
        setNetworkError(t('auth.invalidAadhaarError', 'Please check your 12-digit Aadhaar number and try again.'));
      } else {
        setNetworkError(t('auth.networkError', 'Connection issue — please try again.'));
      }
    } finally {
      setLoading(false);
    }
  };

  const generateDemo = () => {
    const rnd = () => Math.floor(1000 + Math.random() * 9000).toString();
    const mock = `${rnd()} ${rnd()} ${rnd()}`;
    setValue('aadhaarNumber', mock, { shouldValidate: true });
    onSubmit({ aadhaarNumber: mock });
  };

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
            <span>{t('auth.backToMethods', 'Change Method')}</span>
          </button>
        )}
      </div>

      <div className="w-14 h-14 rounded-2xl bg-accent/20 text-ink flex items-center justify-center mb-4 shadow-sm">
        <ShieldCheck className="w-8 h-8 text-primary" />
      </div>

      <h2 className="text-h2 font-semibold text-ink mb-2 text-center">
        {t('auth.aadhaarPrompt', 'Enter your Aadhaar number')}
      </h2>
      <p className="text-body text-ink-muted mb-8 text-center">
        {t('auth.aadhaarSubtext', 'We will send a 6-digit verification code to your Aadhaar-linked mobile.')}
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="w-full space-y-8">
        <div className="relative w-full">
          <label htmlFor="aadhaarNumber" className="block text-body font-medium text-ink mb-2">
            {t('auth.aadhaarLabel', '12-Digit Aadhaar Number')}
          </label>
          <input
            id="aadhaarNumber"
            type="text"
            inputMode="numeric"
            placeholder="XXXX XXXX XXXX"
            className={`w-full min-h-[72px] px-6 text-center text-h2 tracking-wider rounded-xl border-2 transition-colors shadow-sm focus:outline-none focus:ring-4 focus:ring-primary/20 ${
              errors.aadhaarNumber || networkError
                ? 'border-alert focus:border-alert text-alert bg-alert-bg/30'
                : 'border-border focus:border-primary text-ink bg-surface'
            }`}
            {...register('aadhaarNumber', {
              required: t('auth.aadhaarRequired', 'Aadhaar number is required'),
              pattern: {
                value: /^\d{4}\s\d{4}\s\d{4}$/,
                message: t('auth.aadhaarFormatError', 'Must be a 12-digit Aadhaar number'),
              },
            })}
            onChange={(e) => {
              handleInputChange(e);
              setNetworkError(false);
            }}
            disabled={loading}
          />

          <AnimatePresence mode="wait">
            {(errors.aadhaarNumber || networkError) && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0, x: [-2, 2, -2, 2, 0] }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="flex items-center justify-center mt-3 text-alert gap-2"
              >
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span className="text-body font-medium">
                  {errors.aadhaarNumber?.message || networkError}
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="flex flex-col gap-4">
          <Button
            type="submit"
            variant="primary"
            size="kiosk"
            icon={loading ? RefreshCw : ArrowRight}
            disabled={loading}
            className={loading ? 'animate-pulse' : ''}
          >
            {loading ? t('auth.loading', 'Please wait...') : t('auth.continue', 'Continue')}
          </Button>

          <Button
            type="button"
            variant="secondary"
            size="compact"
            icon={ShieldCheck}
            onClick={generateDemo}
            disabled={loading}
          >
            {t('auth.demoAadhaar', 'Use Demo Aadhaar Number')}
          </Button>
        </div>
      </form>
    </motion.div>
  );
};

export default AadhaarNumberInput;
