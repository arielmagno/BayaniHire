import React, { createContext, useContext, useState, ReactNode } from 'react';

import { translations, Language, TranslationKey } from '../locales/translations';

interface TranslationContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: TranslationKey) => string;
}

const TranslationContext = createContext<TranslationContextType | undefined>(undefined);

export function TranslationProvider({ children }: { children: ReactNode }) {
  // Default to Cebuano, check localStorage for user preference
  const [language, setLanguage] = useState<Language>(() => {
    const savedLang = localStorage.getItem('appLanguage') as Language | null;
    return savedLang && ['en', 'tl', 'ceb'].includes(savedLang) ? savedLang : 'ceb';
  });

  // Persist language choice to localStorage when it changes
  const handleSetLanguage = (lang: Language) => {
    setLanguage(lang);
    localStorage.setItem('appLanguage', lang);
  };

  const t = (key: TranslationKey): string => {
    return translations[language][key] || translations['en'][key] || key;
  };

  return (
    <TranslationContext.Provider value={{ language, setLanguage: handleSetLanguage, t }}>
      {children}
    </TranslationContext.Provider>
  );
}

export function useTranslation() {
  const context = useContext(TranslationContext);
  if (context === undefined) {
    throw new Error('useTranslation must be used within a TranslationProvider');
  }
  return context;
}
