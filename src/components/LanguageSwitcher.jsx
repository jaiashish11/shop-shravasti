import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import Icon from './Icons';

export default function LanguageSwitcher() {
  const { lang, setLang, languages, current } = useLanguage();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (!wrapRef.current?.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const choose = (code) => {
    setLang(code);
    setOpen(false);
  };

  return (
    <div className="lang-switch" ref={wrapRef}>
      <button
        type="button"
        className="lang-switch__button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Language: ${current.label}`}
      >
        <Icon name="globe" size={14} />
        <span className="lang-switch__code">{current.short}</span>
        <Icon name="chevron" size={12} className="lang-switch__chevron" />
      </button>

      {open && (
        <ul className="lang-switch__menu" role="listbox" aria-label="Choose language">
          {languages.map((language) => (
            <li key={language.code}>
              <button
                type="button"
                role="option"
                aria-selected={language.code === lang}
                className={language.code === lang ? 'is-active' : ''}
                lang={language.code}
                onClick={() => choose(language.code)}
              >
                <span>{language.native}</span>
                <small>{language.label}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
