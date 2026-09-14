import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence } from 'framer-motion';
import { Eye, HeartHandshake, LogOut } from 'lucide-react';
import KioskLayout from '../components/layout/KioskLayout';
import ErrorBoundary from '../components/common/ErrorBoundary';
import LogoutConfirmModal from '../components/common/LogoutConfirmModal';
import { useSession } from '../hooks/useSession';

import LoginMethodSelector from '../components/auth/LoginMethodSelector';
import AbhaNumberInput from '../components/auth/AbhaNumberInput';
import AadhaarNumberInput from '../components/auth/AadhaarNumberInput';
import RegistrationForm from '../components/auth/RegistrationForm';
import OtpVerification from '../components/auth/OtpVerification';
import ConsentScreen from '../components/auth/ConsentScreen';
import DepartmentSelector from '../components/auth/DepartmentSelector';

const AuthPageContent = () => {
  const { t } = useTranslation();
  const { isAuthenticated, showLogoutConfirm, setShowLogoutConfirm, loggingOut, endSession } =
    useSession();

  // 'method-select' | 'abha-entry' | 'aadhaar-entry' | 'register' | 'otp-verify' | 'consent' | 'department-select'
  const [subStep, setSubStep] = useState('method-select');

  // Flow State
  const [authMethod, setAuthMethod] = useState('abha'); // 'abha' | 'aadhaar' | 'register'
  const [identifier, setIdentifier] = useState('');
  const [txnId, setTxnId] = useState('');
  const [isHighContrast, setIsHighContrast] = useState(false);

  const toggleHighContrast = () => setIsHighContrast((prev) => !prev);

  const handleSelectMethod = (method) => {
    setAuthMethod(method);
    if (method === 'abha') setSubStep('abha-entry');
    else if (method === 'aadhaar') setSubStep('aadhaar-entry');
    else if (method === 'register') setSubStep('register');
  };

  const handleAbhaSuccess = (newTxnId, newAbhaNumber) => {
    setTxnId(newTxnId);
    setIdentifier(newAbhaNumber);
    setSubStep('otp-verify');
  };

  const handleAadhaarSuccess = (newTxnId, newAadhaarNumber) => {
    setTxnId(newTxnId);
    setIdentifier(newAadhaarNumber);
    setSubStep('otp-verify');
  };

  const handleRegistrationSuccess = () => {
    // Patient is newly registered & authenticated, proceed directly to consent
    setSubStep('consent');
  };

  const handleOtpSuccess = () => {
    setSubStep('consent');
  };

  const handleConsentSuccess = () => {
    setSubStep('department-select');
  };

  const handleBackToMethods = () => {
    setSubStep('method-select');
  };

  return (
    <div className={`w-full min-h-screen ${isHighContrast ? 'high-contrast' : ''}`}>
      <KioskLayout>
        {/* Top Header Bar */}
        <div className="w-full flex items-center justify-between mb-8 sm:mb-12">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-primary text-white flex items-center justify-center shadow-card">
              <HeartHandshake className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-[28px] font-semibold text-primary tracking-tight leading-none">
                MediKiosk
              </h1>
              <span className="text-[14px] text-ink-muted font-normal">
                {t('auth.headerSub', 'Patient Identification')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Logout / End Session Button (shown after authentication or on department-select) */}
            {(isAuthenticated || subStep === 'department-select') && (
              <button
                onClick={() => setShowLogoutConfirm(true)}
                className="min-h-[52px] px-4 rounded-lg font-sans text-body font-medium flex items-center gap-2 border-2 border-alert/30 text-alert bg-surface hover:bg-alert-bg/40 shadow-sm transition-all focus:outline-none focus:ring-[3px] focus:ring-alert/30"
                title={t('auth.logoutTooltip', 'End Session')}
              >
                <LogOut className="w-5 h-5" />
                <span className="hidden sm:inline">{t('auth.logoutBtn', 'End Session')}</span>
              </button>
            )}

            {/* High Contrast Mode Toggle */}
            <button
              onClick={toggleHighContrast}
              aria-pressed={isHighContrast}
              className={`min-h-[52px] px-5 rounded-lg font-sans text-body font-medium flex items-center gap-2 border-2 transition-all focus:outline-none focus:ring-[3px] focus:ring-primary ${
                isHighContrast
                  ? 'bg-ink text-white border-ink'
                  : 'bg-surface text-ink border-border hover:border-primary/40 shadow-card'
              }`}
            >
              <Eye className="w-5 h-5" />
              <span>
                {isHighContrast
                  ? t('welcome.normalContrast', 'Standard Contrast')
                  : t('welcome.highContrast', 'Large Text / High Contrast')}
              </span>
            </button>
          </div>
        </div>

        {/* Form Container with AnimatePresence */}
        <div className="w-full flex-1 flex flex-col justify-center relative overflow-hidden px-2 pb-12">
          <AnimatePresence mode="wait">
            {subStep === 'method-select' && (
              <LoginMethodSelector key="method-select" onSelectMethod={handleSelectMethod} />
            )}

            {subStep === 'abha-entry' && (
              <AbhaNumberInput
                key="abha"
                onSuccess={handleAbhaSuccess}
                onBack={handleBackToMethods}
                onGoToRegister={() => handleSelectMethod('register')}
              />
            )}

            {subStep === 'aadhaar-entry' && (
              <AadhaarNumberInput
                key="aadhaar"
                onSuccess={handleAadhaarSuccess}
                onBack={handleBackToMethods}
              />
            )}

            {subStep === 'register' && (
              <RegistrationForm
                key="register"
                onSuccess={handleRegistrationSuccess}
                onBack={handleBackToMethods}
                onGoToLogin={handleBackToMethods}
              />
            )}

            {subStep === 'otp-verify' && (
              <OtpVerification
                key="otp"
                authType={authMethod}
                identifier={identifier}
                initialTxnId={txnId}
                onSuccess={handleOtpSuccess}
                onBack={() => {
                  if (authMethod === 'aadhaar') setSubStep('aadhaar-entry');
                  else setSubStep('abha-entry');
                }}
              />
            )}

            {subStep === 'consent' && (
              <ConsentScreen key="consent" onSuccess={handleConsentSuccess} />
            )}

            {subStep === 'department-select' && <DepartmentSelector key="department" />}
          </AnimatePresence>
        </div>

        {/* Logout Confirmation Dialog */}
        <LogoutConfirmModal
          isOpen={showLogoutConfirm}
          onConfirm={endSession}
          onCancel={() => setShowLogoutConfirm(false)}
          loading={loggingOut}
        />
      </KioskLayout>
    </div>
  );
};

const AuthPage = () => {
  return (
    <ErrorBoundary>
      <AuthPageContent />
    </ErrorBoundary>
  );
};

export default AuthPage;

