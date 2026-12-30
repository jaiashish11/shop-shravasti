import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { seedCategories } from '../data/categories';
import { DICTIONARY, LANGUAGES, translate } from '../i18n/translations';
import { useStoreSettings } from './StoreSettingsContext';

const LanguageContext = createContext(null);
const KEY = 'ss_language';
const seedById = new Map(seedCategories.map((category) => [category.id, category]));

/** Pickup-only copy used whenever the seller switches home delivery off. */
const PICKUP_ONLY_COPY = {
  'announce.delivery': 'Store pickup at Jaiswal Vastralaya & Jaiswal General Store, Katra Bazar',
  'announce.free': 'Free store pickup · no extra charges',
  'header.deliverTo': 'Pick from store',
  'header.nowDelivering': 'Pickup at {area}',
  'header.chooseArea': 'Choose pickup store',
  'hero.lede':
    'Groceries, clothes, toys and sacred souvenirs from the land of the Buddha — plus hotel stays and property listings. Handpicked locally, ready for store pickup.',
  'hero.fifteen': 'Easy store pickup',
  'hero.statFree': 'orders with free store pickup',
  'trust.delivery': 'Store pickup',
  'trust.deliverySub': 'Collect from our Katra Bazar stores',
  'trust.free': 'Free store pickup',
  'trust.freeSub': 'Pay only for your items',
  'trust.paySub': 'Pay at the store or by UPI',
  'story.pricesText': 'MRP and discount are shown upfront. No surprise charges at checkout.',
  'footer.about':
    'A hyperlocal store for the people and travellers of Shravasti — everyday essentials, local craft and thoughtful souvenirs, ready for store pickup.',
  'footer.delivery': 'Store pickup',
  'footer.cod': 'Pay at store / UPI',
};

/** Cash-only copy used whenever the seller switches prepaid UPI off. */
const CASH_ONLY_COPY = {
  'trust.paySub': 'Pay cash at the store or when your order arrives',
  'footer.cod': 'Cash on delivery / at store',
};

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

  const { deliveryEnabled, prepaidUpiEnabled } = useStoreSettings();

  const t = useCallback(
    (key, vars, fallback) => {
      const overrides =
        !prepaidUpiEnabled
          ? { ...PICKUP_ONLY_COPY, ...CASH_ONLY_COPY }
          : !deliveryEnabled
            ? PICKUP_ONLY_COPY
            : null;
      if (overrides && Object.prototype.hasOwnProperty.call(overrides, key)) {
        return overrides[key].replace(/\{(\w+)\}/g, (match, name) =>
          vars?.[name] === undefined || vars?.[name] === null ? match : String(vars[name]),
        );
      }
      return translate(lang, key, vars, fallback);
    },
    [lang, deliveryEnabled, prepaidUpiEnabled],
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
