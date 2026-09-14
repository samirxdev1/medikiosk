import React, { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion, AnimatePresence } from 'framer-motion';
import {
  User,
  Phone,
  ShieldCheck,
  Calendar,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
  LogIn,
} from 'lucide-react';
import Button from '../common/Button';
import { registerPatient } from '../../services/authService';
import { useAuth } from '../../context/AuthContext';
import { usePatient } from '../../context/PatientContext';

const RegistrationForm = ({ onSuccess, onBack, onGoToLogin }) => {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const { login } = useAuth();
  const { setPatient } = usePatient();

  const [loading, setLoading] = useState(false);
  const [conflictError, setConflictError] = useState(null);
  const [formError, setFormError] = useState(null);

  // Separate Day, Month, Year for kiosk-friendly large date entry
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 100 }, (_, i) => currentYear - i);
  const months = [
    { value: '01', label: 'Jan' },
    { value: '02', label: 'Feb' },
    { value: '03', label: 'Mar' },
    { value: '04', label: 'Apr' },
    { value: '05', label: 'May' },
    { value: '06', label: 'Jun' },
    { value: '07', label: 'Jul' },
    { value: '08', label: 'Aug' },
    { value: '09', label: 'Sep' },
    { value: '10', label: 'Oct' },
    { value: '11', label: 'Nov' },
    { value: '12', label: 'Dec' },
  ];
  const days = Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, '0'));

  const {
    register,
    handleSubmit,
    control,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      name: '',
      mobile: '',
      aadhaarNumber: '',
      gender: 'M',
      dobDay: '01',
      dobMonth: '01',
      dobYear: '1990',
    },
  });

  const selectedGender = watch('gender');

  const formatAadhaar = (val) => {
    const raw = val.replace(/\D/g, '').substring(0, 12);
    let formatted = '';
    if (raw.length > 0) formatted += raw.substring(0, 4);
    if (raw.length > 4) formatted += ' ' + raw.substring(4, 8);
    if (raw.length > 8) formatted += ' ' + raw.substring(8, 12);
    return formatted;
  };

  const handleAadhaarChange = (e) => {
    const formatted = formatAadhaar(e.target.value);
    setValue('aadhaarNumber', formatted, { shouldValidate: true });
  };

  const onSubmit = async (data) => {
    setLoading(true);
    setConflictError(null);
    setFormError(null);

    const dateOfBirth = `${data.dobYear}-${data.dobMonth}-${data.dobDay}`;

    const payload = {
      name: data.name.trim(),
      mobile: data.mobile.trim(),
      gender: data.gender,
      dateOfBirth,
    };

    if (data.aadhaarNumber && data.aadhaarNumber.trim()) {
      payload.aadhaarNumber = data.aadhaarNumber.trim();
    }

    try {
      const response = await registerPatient(payload);
      if (response && response.data) {
        const { patientId, name, mobile, gender, dateOfBirth: dob, token } = response.data;
        if (token) {
          login(token);
        }
        setPatient({
          id: patientId,
          name,
          mobile,
          gender,
          dateOfBirth: dob,
          abhaNumber: null,
          aadhaarNumber: payload.aadhaarNumber || null,
        });
        onSuccess();
      }
    } catch (err) {
      if (err.status === 409 || err.code === 'PATIENT_ALREADY_EXISTS') {
        setConflictError(
          t(
            'auth.alreadyRegistered',
            "It looks like you're already registered — try logging in instead"
          )
        );
      } else {
        setFormError(
          err.message || t('auth.registrationFailed', 'Registration could not be completed. Please try again.')
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: prefersReducedMotion ? 0 : 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: prefersReducedMotion ? 0 : -20 }}
      transition={{ duration: 0.3, ease: 'easeInOut' }}
      className="w-full max-w-[640px] flex flex-col items-center mx-auto"
    >
      <div className="w-full flex items-center justify-between mb-4">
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

      <h2 className="text-h2 font-semibold text-ink mb-2 text-center">
        {t('auth.registerTitle', 'New Patient Registration')}
      </h2>
      <p className="text-body text-ink-muted mb-8 text-center">
        {t('auth.registerSubtitle', 'Please fill in your details to create your digital hospital record.')}
      </p>

      {/* 409 Conflict Banner */}
      <AnimatePresence>
        {conflictError && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="w-full p-5 mb-6 rounded-xl bg-accent/20 border-2 border-accent flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm"
          >
            <div className="flex items-center gap-3 text-ink">
              <AlertCircle className="w-6 h-6 text-primary shrink-0" />
              <span className="text-body font-medium">{conflictError}</span>
            </div>
            {onGoToLogin && (
              <Button
                type="button"
                variant="primary"
                size="compact"
                icon={LogIn}
                onClick={onGoToLogin}
                fullWidth={false}
              >
                {t('auth.goToLogin', 'Log In Now')}
              </Button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <form onSubmit={handleSubmit(onSubmit)} className="w-full space-y-6">
        {/* Full Name */}
        <div>
          <label htmlFor="reg-name" className="block text-body font-medium text-ink mb-2">
            {t('auth.fullName', 'Full Name')} <span className="text-alert">*</span>
          </label>
          <div className="relative">
            <input
              id="reg-name"
              type="text"
              placeholder={t('auth.fullNamePlaceholder', 'e.g. Ramesh Kumar')}
              className={`w-full min-h-[58px] px-5 rounded-xl border-2 text-body-lg transition-colors focus:outline-none focus:ring-4 focus:ring-primary/20 ${errors.name
                  ? 'border-alert focus:border-alert bg-alert-bg/30 text-alert'
                  : 'border-border focus:border-primary text-ink bg-surface'
                }`}
              {...register('name', {
                required: t('auth.nameRequired', 'Please enter your full name'),
                minLength: { value: 2, message: t('auth.nameMin', 'Name must be at least 2 characters') },
              })}
              disabled={loading}
            />
          </div>
          {errors.name && (
            <p className="mt-1.5 text-body-sm text-alert flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4" />
              <span>{errors.name.message}</span>
            </p>
          )}
        </div>

        {/* Mobile Number */}
        <div>
          <label htmlFor="reg-mobile" className="block text-body font-medium text-ink mb-2">
            {t('auth.mobileNumber', 'Mobile Number')} <span className="text-alert">*</span>
          </label>
          <div className="relative">
            <input
              id="reg-mobile"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              placeholder="10-digit mobile number"
              className={`w-full min-h-[58px] px-5 rounded-xl border-2 text-body-lg tracking-wider transition-colors focus:outline-none focus:ring-4 focus:ring-primary/20 ${errors.mobile
                  ? 'border-alert focus:border-alert bg-alert-bg/30 text-alert'
                  : 'border-border focus:border-primary text-ink bg-surface'
                }`}
              {...register('mobile', {
                required: t('auth.mobileRequired', 'Mobile number is required'),
                pattern: {
                  value: /^\d{10}$/,
                  message: t('auth.mobileFormat', 'Must be a valid 10-digit mobile number'),
                },
              })}
              disabled={loading}
            />
          </div>
          {errors.mobile && (
            <p className="mt-1.5 text-body-sm text-alert flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4" />
              <span>{errors.mobile.message}</span>
            </p>
          )}
        </div>

        {/* Gender Selection (Large Tappable Buttons) */}
        <div>
          <label className="block text-body font-medium text-ink mb-2">
            {t('auth.gender', 'Gender')} <span className="text-alert">*</span>
          </label>
          <Controller
            name="gender"
            control={control}
            render={({ field }) => (
              <div className="grid grid-cols-3 gap-3 sm:gap-4">
                {[
                  { value: 'M', label: t('auth.genderMale', 'Male') },
                  { value: 'F', label: t('auth.genderFemale', 'Female') },
                  { value: 'O', label: t('auth.genderOther', 'Other') },
                ].map((g) => {
                  const isSelected = field.value === g.value;
                  return (
                    <button
                      key={g.value}
                      type="button"
                      onClick={() => field.onChange(g.value)}
                      className={`min-h-[58px] p-3 rounded-xl border-2 font-semibold text-body-lg flex items-center justify-center transition-all focus:outline-none focus:ring-4 focus:ring-primary/20 ${isSelected
                          ? 'border-primary bg-primary text-white shadow-card'
                          : 'border-border bg-surface text-ink hover:border-primary/40'
                        }`}
                    >
                      {g.label}
                    </button>
                  );
                })}
              </div>
            )}
          />
        </div>

        {/* Date of Birth: Large Touch-Target Selectors */}
        <div>
          <label className="block text-body font-medium text-ink mb-2">
            {t('auth.dob', 'Date of Birth')} <span className="text-alert">*</span>
          </label>
          <div className="grid grid-cols-3 gap-3">
            {/* Day */}
            <div>
              <span className="block text-caption text-ink-muted mb-1">
                {t('auth.day', 'Day')}
              </span>
              <select
                className="w-full min-h-[56px] px-3 rounded-xl border-2 border-border bg-surface text-ink text-body-lg font-medium focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/20 shadow-sm"
                {...register('dobDay')}
                disabled={loading}
              >
                {days.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            {/* Month */}
            <div>
              <span className="block text-caption text-ink-muted mb-1">
                {t('auth.month', 'Month')}
              </span>
              <select
                className="w-full min-h-[56px] px-3 rounded-xl border-2 border-border bg-surface text-ink text-body-lg font-medium focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/20 shadow-sm"
                {...register('dobMonth')}
                disabled={loading}
              >
                {months.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Year */}
            <div>
              <span className="block text-caption text-ink-muted mb-1">
                {t('auth.year', 'Year')}
              </span>
              <select
                className="w-full min-h-[56px] px-3 rounded-xl border-2 border-border bg-surface text-ink text-body-lg font-medium focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/20 shadow-sm"
                {...register('dobYear')}
                disabled={loading}
              >
                {years.map((y) => (
                  <option key={y} value={String(y)}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Aadhaar Number (Optional) */}
        <div>
          <label htmlFor="reg-aadhaar" className="block text-body font-medium text-ink mb-1">
            {t('auth.aadhaarOptional', 'Aadhaar Number (Optional)')}
          </label>
          <p className="text-body-sm text-ink-muted mb-2">
            {t('auth.aadhaarHelp', 'If provided, links your health record to your Aadhaar identity.')}
          </p>
          <input
            id="reg-aadhaar"
            type="text"
            inputMode="numeric"
            placeholder="XXXX XXXX XXXX (Optional)"
            className={`w-full min-h-[58px] px-5 rounded-xl border-2 text-body-lg tracking-wider transition-colors focus:outline-none focus:ring-4 focus:ring-primary/20 ${errors.aadhaarNumber
                ? 'border-alert focus:border-alert bg-alert-bg/30 text-alert'
                : 'border-border focus:border-primary text-ink bg-surface'
              }`}
            {...register('aadhaarNumber', {
              validate: (val) => {
                if (!val || !val.trim()) return true;
                const cleaned = val.replace(/\s+/g, '');
                return /^\d{12}$/.test(cleaned) || t('auth.aadhaarFormatError', 'Must be a 12-digit Aadhaar number');
              },
            })}
            onChange={handleAadhaarChange}
            disabled={loading}
          />
          {errors.aadhaarNumber && (
            <p className="mt-1.5 text-body-sm text-alert flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4" />
              <span>{errors.aadhaarNumber.message}</span>
            </p>
          )}
        </div>

        {formError && (
          <div className="p-4 rounded-xl bg-alert-bg border border-alert text-alert text-body font-medium flex items-center gap-2">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {/* Submit Action */}
        <div className="pt-4">
          <Button
            type="submit"
            variant="primary"
            size="kiosk"
            icon={loading ? RefreshCw : ArrowRight}
            disabled={loading}
            className={loading ? 'animate-pulse' : ''}
          >
            {loading
              ? t('auth.registering', 'Creating your record...')
              : t('auth.registerSubmit', 'Complete Registration & Continue')}
          </Button>
        </div>
      </form>
    </motion.div>
  );
};

export default RegistrationForm;
