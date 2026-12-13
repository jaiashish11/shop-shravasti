import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { seedCategories } from '../data/categories';
import { DICTIONARY, LANGUAGES, translate } from '../i18n/translations';

const LanguageContext = createContext(null);
const KEY = 'ss_language';
const seedById = new Map(seedCategories.map((category) => [category.id, category]));

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      const stored = localStorage.getItem(KEY);
      if (LANGUAGES.some((language) => language.code === stored)) return stored;
    } catch {
      /* storage unavailable */
    }
    return 'en';
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(KEY, lang);
    } catch {
      /* storage unavailable */
    }
  }, [lang]);

  const setLang = useCallback((code) => {
    if (DICTIONARY[code]) setLangState(code);
  }, []);

  const t = useCallback(
    (key, vars, fallback) => translate(lang, key, vars, fallback),
    [lang],
  );

  const current = useMemo(
    () => LANGUAGES.find((language) => language.code === lang) || LANGUAGES[0],
    [lang],
  );

  /**
   * Seed category names/blurbs have translations so the storefront reads
   * naturally in every language. But once a seller renames (or re-describes) a
   * category, that deliberate edit must win in every language instead of being
   * hidden behind the translated seed text.
   */
  const categoryName = useCallback(
    (category) => {
      if (!category) return '';
      const seed = seedById.get(category.id);
      if (seed && category.name && category.name !== seed.name) return category.name;
      return t(`categories.${category.id}.name`, null, category.name);
    },
    [t],
  );

  const categoryBlurb = useCallback(
    (category) => {
      if (!category) return '';
      const seed = seedById.get(category.id);
      if (seed && category.blurb && category.blurb !== seed.blurb) return category.blurb;
      return t(`categories.${category.id}.blurb`, null, category.blurb);
    },
    [t],
  );

  const value = useMemo(
    () => ({
      lang,
      setLang,
      t,
      languages: LANGUAGES,
      current,
      categoryName,
      categoryBlurb,
    }),
    [lang, setLang, t, current, categoryName, categoryBlurb],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return context;
}
