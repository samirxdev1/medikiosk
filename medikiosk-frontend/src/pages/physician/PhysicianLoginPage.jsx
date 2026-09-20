import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import { Stethoscope, Eye, EyeOff, Lock, UserCheck, AlertCircle, Loader2 } from 'lucide-react';
import { usePhysicianAuth } from '../../context/PhysicianAuthContext';
import { loginPhysician } from '../../services/physicianService';

const PhysicianLoginPage = () => {
  const navigate = useNavigate();
  const { login } = usePhysicianAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const hospitalName = import.meta.env.VITE_HOSPITAL_NAME || 'City Care Hospital';

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isValid },
  } = useForm({
    mode: 'onChange',
    defaultValues: {
      staffId: '',
      password: '',
    },
  });

  const onSubmit = async (data) => {
    setServerError(null);
    setIsLoading(true);

    try {
      const response = await loginPhysician(data.staffId, data.password);
      if (response && response.token && response.physician) {
        login(response.token, response.physician);
        navigate('/physician/queue', { replace: true });
      } else {
        setServerError('Unexpected response format from server.');
      }
    } catch (err) {
      if (err.status === 400 || err.code === 'MISSING_CREDENTIALS') {
        if (!data.staffId) {
          setError('staffId', { type: 'manual', message: 'Staff ID is required' });
        }
        if (!data.password) {
          setError('password', { type: 'manual', message: 'Password is required' });
        }
      } else if (err.status === 401 || err.code === 'INVALID_CREDENTIALS') {
        // Generic security-conscious error message (does not reveal whether staffId or password was wrong)
        setServerError('Incorrect staff ID or password.');
      } else {
        setServerError(err.message || 'Unable to connect to server. Please check network and try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18 }}
      className="min-h-screen bg-base flex flex-col justify-center items-center px-4 py-8 font-sans"
    >
      <div className="w-full max-w-md">
        {/* Header Branding */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-primary text-white mb-3 shadow-sm">
            <Stethoscope className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-ink tracking-tight">{hospitalName}</h1>
          <p className="text-sm font-medium text-ink-muted mt-1">Physician & Staff Portal</p>
        </div>

        {/* Login Card */}
        <div className="bg-surface border border-border rounded-xl shadow-card p-6 sm:p-8">
          <h2 className="text-lg font-semibold text-ink mb-1">Staff Authentication</h2>
          <p className="text-xs text-ink-muted mb-6">
            Sign in with your hospital staff credentials to access patient queue and clinical summaries.
          </p>

          {/* Server / Auth Error Banner */}
          {serverError && (
            <div className="mb-5 p-3 rounded-lg bg-alert-bg border border-alert/30 text-alert flex items-start space-x-2.5 text-xs">
              <AlertCircle className="w-4 h-4 text-alert shrink-0 mt-0.5" />
              <div className="flex-1 font-medium">{serverError}</div>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            {/* Staff ID Field */}
            <div>
              <label htmlFor="staffId" className="block text-xs font-semibold text-ink mb-1.5">
                Staff ID
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-ink-muted">
                  <UserCheck className="w-4 h-4" />
                </div>
                <input
                  id="staffId"
                  type="text"
                  autoComplete="username"
                  placeholder="e.g. DEMO001"
                  className={`w-full pl-9 pr-3 py-2 text-sm bg-surface border rounded-lg text-ink placeholder-ink-muted/50 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors ${
                    errors.staffId ? 'border-alert focus:ring-alert/20 focus:border-alert' : 'border-border'
                  }`}
                  {...register('staffId', {
                    required: 'Staff ID is required',
                  })}
                />
              </div>
              {errors.staffId && (
                <p className="mt-1 text-xs text-alert font-medium">{errors.staffId.message}</p>
              )}
            </div>

            {/* Password Field */}
            <div>
              <label htmlFor="password font-semibold" className="block text-xs font-semibold text-ink mb-1.5">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-ink-muted">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  className={`w-full pl-9 pr-10 py-2 text-sm bg-surface border rounded-lg text-ink placeholder-ink-muted/50 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors ${
                    errors.password ? 'border-alert focus:ring-alert/20 focus:border-alert' : 'border-border'
                  }`}
                  {...register('password', {
                    required: 'Password is required',
                  })}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-ink-muted hover:text-ink transition-colors cursor-pointer"
                  tabIndex={-1}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-alert font-medium">{errors.password.message}</p>
              )}
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={!isValid || isLoading}
                className={`w-full py-2.5 px-4 rounded-lg font-semibold text-sm text-white bg-primary hover:bg-primary-dark transition-all duration-150 flex items-center justify-center space-x-2 cursor-pointer shadow-sm ${
                  (!isValid || isLoading) ? 'opacity-60 cursor-not-allowed hover:bg-primary' : ''
                }`}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                    <span>Authenticating...</span>
                  </>
                ) : (
                  <span>Login to Portal</span>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Clinical Note Footer */}
        <div className="mt-6 text-center text-xs text-ink-muted">
          <span>Protected Clinical Portal — Unauthorized Access Prohibited</span>
        </div>
      </div>
    </motion.div>
  );
};

export default PhysicianLoginPage;
