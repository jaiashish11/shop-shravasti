import { useCallback, useEffect, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { startVoiceSearch, openDeviceSettings } from '../lib/voiceSearch';
import Icon from './Icons';

export default function VoiceSearchModal({ open, onClose, onResult }) {
  const { t, lang } = useLanguage();
  const [state, setState] = useState('listening'); // listening | error
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState('');
  const controllerRef = useRef(null);

  const stop = useCallback(() => {
    controllerRef.current?.stop?.();
    controllerRef.current = null;
  }, []);

  const start = useCallback(() => {
    stop();
    setState('listening');
    setTranscript('');
    setError('');
    controllerRef.current = startVoiceSearch({
      language: lang,
      onPartial: setTranscript,
      onResult: (text) => {
        controllerRef.current = null;
        onResult?.(text);
        onClose?.();
      },
      onError: (message) => {
        setState('error');
        setError(message);
      },
      onEnd: () => {
        controllerRef.current = null;
      },
    });
  }, [lang, onClose, onResult, stop]);

  useEffect(() => {
    if (!open) {
      stop();
      return undefined;
    }
    start();
    return () => stop();
  }, [open, start, stop]);

  if (!open) return null;

  const canOpenSettings = openDeviceSettings !== undefined;

  return (
    <div className="search-overlay" role="dialog" aria-modal="true" aria-label={t('voice.title')}>
      <div className="search-sheet voice-sheet">
        <div className="search-sheet__head">
          <strong>
            <Icon name="mic" size={18} /> {t('voice.title')}
          </strong>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t('voice.close')}>
            <Icon name="close" size={18} />
          </button>
        </div>

        <div className={`voice-orb${state === 'listening' ? ' is-listening' : ''}`} aria-hidden="true">
          <Icon name="mic" size={34} />
        </div>

        <h3>{state === 'listening' ? t('voice.listening') : t('voice.tryAgain')}</h3>
        {transcript && <p className="voice-sheet__transcript">“{transcript}”</p>}
        {state === 'listening' && !transcript && <p className="muted">{t('voice.hint')}</p>}
        {error && (
          <div className="form-alert" role="alert">
            <Icon name="alert" size={17} /> {error}
          </div>
        )}

        <div className="voice-sheet__examples">
          <span>{t('voice.trySaying')}</span>
          {['atta', 'saree', 'milk', 'surf'].map((example) => (
            <button
              key={example}
              type="button"
              className="chip"
              onClick={() => {
                stop();
                onResult?.(example);
                onClose?.();
              }}
            >
              {example}
            </button>
          ))}
        </div>

        <div className="voice-sheet__actions">
          <button type="button" className="btn btn--outline" onClick={onClose}>
            {t('voice.cancel')}
          </button>
          {state === 'listening' ? (
            <button type="button" className="btn btn--primary" onClick={stop}>
              <Icon name="mic" size={16} /> {t('voice.stop')}
            </button>
          ) : (
            <button type="button" className="btn btn--primary" onClick={start}>
              <Icon name="refresh" size={16} /> {t('voice.retry')}
            </button>
          )}
        </div>
        {error && canOpenSettings && (
          <button
            type="button"
            className="text-link voice-sheet__settings"
            onClick={() => openDeviceSettings()}
          >
            <Icon name="settings" size={14} /> {t('voice.openSettings')}
          </button>
        )}
      </div>
    </div>
  );
}
