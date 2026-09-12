import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useApi } from '../../hooks/useApi';
import { getLanguages } from '../../services/languageService';

const LanguageSelector = () => {
  const { i18n } = useTranslation();
  const { data: languages, loading, error, execute } = useApi(getLanguages);

  useEffect(() => {
    execute().catch(() => {});
  }, [execute]);

  if (loading) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <div className="w-24 h-[56px] rounded-lg bg-border animate-none" />
        <div className="w-24 h-[56px] rounded-lg bg-border animate-none" />
        <div className="w-24 h-[56px] rounded-lg bg-border animate-none" />
      </div>
    );
  }

  const renderLanguages = languages?.length > 0 ? languages : [{ code: 'en', nativeName: 'English' }];

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-wrap justify-end gap-2">
        {renderLanguages.map((lang) => {
          const isActive = i18n.language === lang.code;
          return (
            <motion.button
              key={lang.code}
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
              onClick={() => i18n.changeLanguage(lang.code)}
              aria-label={`Select ${lang.nativeName}`}
              className={`min-h-[56px] px-6 rounded-lg text-body-lg font-sans focus:outline-none focus:ring-[3px] focus:ring-primary focus:ring-offset-2 transition-colors ${
                isActive 
                  ? 'bg-primary text-white' 
                  : 'bg-surface border border-border text-ink hover:bg-base'
              }`}
            >
              {lang.nativeName}
            </motion.button>
          );
        })}
      </div>
      {error && (
        <span className="text-caption text-ink-muted">
          Some languages may not be available right now
        </span>
      )}
    </div>
  );
};

export default LanguageSelector;
