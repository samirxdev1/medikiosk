import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import { CreditCard, ShieldCheck, UserPlus, ArrowRight } from 'lucide-react';

const LoginMethodSelector = ({ onSelectMethod }) => {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();

  const options = [
    {
      id: 'abha',
      title: t('auth.methodAbhaTitle', 'Login with ABHA Number'),
      desc: t('auth.methodAbhaDesc', 'Use your 14-digit Ayushman Bharat Health Account number'),
      icon: CreditCard,
      badge: t('auth.methodAbhaBadge', 'Recommended'),
      badgeColor: 'bg-primary/10 text-primary border-primary/20',
      iconColor: 'bg-primary text-white',
    },
    {
      id: 'aadhaar',
      title: t('auth.methodAadhaarTitle', 'Login with Aadhaar Number'),
      desc: t('auth.methodAadhaarDesc', 'Use your 12-digit Aadhaar identity number'),
      icon: ShieldCheck,
      badge: null,
      iconColor: 'bg-accent text-ink',
    },
    {
      id: 'register',
      title: t('auth.methodRegisterTitle', 'New Patient — Register'),
      desc: t('auth.methodRegisterDesc', 'First visit or no ABHA/Aadhaar? Register here in 1 minute'),
      icon: UserPlus,
      badge: t('auth.methodRegisterBadge', 'Quick Setup'),
      badgeColor: 'bg-success/10 text-success border-success/20',
      iconColor: 'bg-success text-white',
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, x: prefersReducedMotion ? 0 : 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: prefersReducedMotion ? 0 : -20 }}
      transition={{ duration: 0.3, ease: 'easeInOut' }}
      className="w-full max-w-[640px] flex flex-col items-center mx-auto"
    >
      <div className="text-center mb-8">
        <h2 className="text-h2 font-semibold text-ink mb-2">
          {t('auth.selectMethodTitle', 'How would you like to identify yourself?')}
        </h2>
        <p className="text-body text-ink-muted">
          {t('auth.selectMethodSubtitle', 'Choose an option below to access or create your hospital visit record.')}
        </p>
      </div>

      <div className="w-full space-y-4">
        {options.map((opt, idx) => {
          const Icon = opt.icon;
          return (
            <motion.button
              key={opt.id}
              onClick={() => onSelectMethod(opt.id)}
              initial={prefersReducedMotion ? {} : { opacity: 0, y: 12 }}
              animate={prefersReducedMotion ? {} : { opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.08, duration: 0.25 }}
              whileTap={prefersReducedMotion ? {} : { scale: 0.98 }}
              className="w-full min-h-[96px] p-5 rounded-2xl bg-surface border-2 border-border hover:border-primary/50 shadow-card hover:shadow-elevated transition-all flex items-center justify-between text-left group focus:outline-none focus:ring-4 focus:ring-primary/20"
            >
              <div className="flex items-center gap-4 sm:gap-5 flex-1 pr-2">
                <div className={`w-14 h-14 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${opt.iconColor}`}>
                  <Icon className="w-7 h-7" />
                </div>
                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-[20px] font-semibold text-ink leading-tight group-hover:text-primary transition-colors">
                      {opt.title}
                    </span>
                    {opt.badge && (
                      <span className={`text-[12px] font-medium px-2 py-0.5 rounded-full border ${opt.badgeColor}`}>
                        {opt.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-body-sm text-ink-muted leading-relaxed">
                    {opt.desc}
                  </p>
                </div>
              </div>

              <div className="w-10 h-10 rounded-full bg-border/40 flex items-center justify-center text-ink-muted group-hover:bg-primary group-hover:text-white transition-all shrink-0">
                <ArrowRight className="w-5 h-5" />
              </div>
            </motion.button>
          );
        })}
      </div>
    </motion.div>
  );
};

export default LoginMethodSelector;
