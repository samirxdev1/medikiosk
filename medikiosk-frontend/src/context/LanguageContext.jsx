import React, { createContext, useContext, useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

const LanguageContext = createContext(null);

export const LanguageProvider = ({ children }) => {
  const { i18n } = useTranslation();
  // Initially null or current i18n language if explicit choice was saved/selected
  const [selectedLanguage, setSelectedLanguageState] = useState(i18n.language || 'en');
  const [hasExplicitSelection, setHasExplicitSelection] = useState(false);
  const [languagesList, setLanguagesList] = useState([]);

  useEffect(() => {
    if (i18n.language && i18n.language !== selectedLanguage) {
      setSelectedLanguageState(i18n.language);
    }
  }, [i18n.language]);

  const changeLanguage = (langCode) => {
    setSelectedLanguageState(langCode);
    setHasExplicitSelection(true);
    i18n.changeLanguage(langCode);
  };

  return (
    <LanguageContext.Provider
      value={{
        selectedLanguage,
        hasExplicitSelection,
        changeLanguage,
        languagesList,
        setLanguagesList,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
