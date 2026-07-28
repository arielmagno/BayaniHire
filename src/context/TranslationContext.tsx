import { ReactNode, useCallback } from 'react';

import { Language, TranslationKey, translations } from '../locales/translations';
import { useSettingsStore } from '../store';

/**
 * Global language / translation hook.
 *
 * The language preference lives in the persisted settings store
 * (`useSettingsStore.language`), so changing it in Settings updates every
 * subscribed component app-wide immediately. This hook is a thin wrapper that
 * adds the `t()` lookup with English fallback.
 */
type TranslateParams = Record<string, string | number>;

export function useTranslation(): {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: TranslationKey, params?: TranslateParams) => string;
} {
  const language = useSettingsStore((s) => s.language);
  const setLanguage = useSettingsStore((s) => s.setLanguage);

  const t = useCallback(
    (key: TranslationKey, params?: TranslateParams): string => {
      const template = translations[language][key] || translations.en[key] || key;
      if (!params) return template;
      return template.replace(/\{(\w+)\}/g, (match, name: string) =>
        name in params ? String(params[name]) : match,
      );
    },
    [language],
  );

  return { language, setLanguage, t };
}

/**
 * Kept for compatibility with existing mount points (main.tsx). State now
 * lives in the settings store, so this is a passthrough.
 */
export function TranslationProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
