import { useEffect, useRef, useState } from 'react';
import Icon from './Icons';
import { isNativeAndroidApp } from '../lib/nativeApp';
import { readJSON, writeJSON } from '../lib/storage';

const INSTALL_PROMPT_SEEN_KEY = 'install_prompt_seen';
const markInstallPromptSeen = () => writeJSON(INSTALL_PROMPT_SEEN_KEY, true);

/**
 * PWA install + web update affordance.
 * In a Capacitor WebView `beforeinstallprompt` never fires, and Android app
 * updates are handled by the top announcement banner in Header, so this
 * component stays quiet inside the native Android app.
 */
export default function AppPrompt() {
  const [installEvent, setInstallEvent] = useState(null);
  const [updateWorker, setUpdateWorker] = useState(null);
  const [showHelp, setShowHelp] = useState(false);
  const [standalone, setStandalone] = useState(false);
  const installRef = useRef(null);
  const registrationRef = useRef(null);
  const reloadingRef = useRef(false);
  const isNativeApp = isNativeAndroidApp();

  useEffect(() => {
    if (isNativeApp) return undefined;

    setStandalone(
      window.matchMedia('(display-mode: standalone)').matches ||
        window.navigator.standalone === true,
    );

    const onBeforeInstall = (event) => {
      event.preventDefault();
      if (readJSON(INSTALL_PROMPT_SEEN_KEY, false)) return;
      installRef.current = event;
      setInstallEvent(event);
      markInstallPromptSeen();
    };

    const onInstallRequest = () => {
      if (installRef.current) {
        installRef.current.prompt();
        installRef.current.userChoice?.finally(() => {
          installRef.current = null;
          setInstallEvent(null);
          markInstallPromptSeen();
        });
      } else {
        setShowHelp(true);
      }
    };

    const onControllerChange = () => {
      if (reloadingRef.current) window.location.reload();
    };

    let onUpdateFound;
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('shop:install-app', onInstallRequest);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
      navigator.serviceWorker.ready
        .then((registration) => {
          registrationRef.current = registration;
          onUpdateFound = () => {
            const worker = registration.installing;
            if (!worker) return;
            worker.addEventListener('statechange', () => {
              if (worker.state === 'installed' && navigator.serviceWorker.controller) {
                setUpdateWorker(worker);
              }
            });
          };
          registration.addEventListener('updatefound', onUpdateFound);
        })
        .catch(() => undefined);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('shop:install-app', onInstallRequest);
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
        const registration = registrationRef.current;
        if (registration && onUpdateFound) {
          registration.removeEventListener('updatefound', onUpdateFound);
        }
      }
    };
  }, [isNativeApp]);

  if (isNativeApp || standalone) return null;
  if (!installEvent && !updateWorker && !showHelp) return null;

  const updating = Boolean(updateWorker);

  const install = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    await installEvent.userChoice;
    installRef.current = null;
    setInstallEvent(null);
    markInstallPromptSeen();
  };

  const reload = () => {
    if (!updateWorker) return;
    reloadingRef.current = true;
    updateWorker.postMessage({ type: 'SKIP_WAITING' });
    window.setTimeout(() => window.location.reload(), 1200);
  };

  return (
    <aside className="app-prompt" role="status" aria-live="polite">
      <span className="app-prompt__icon" aria-hidden="true">
        <Icon name={updating ? 'refresh' : 'sparkle'} size={19} />
      </span>
      <div className="app-prompt__copy">
        <strong>{updating ? 'A fresh version is ready' : 'Take Shop Shravasti with you'}</strong>
        <p>
          {updating
            ? 'Reload to get the latest look and fixes.'
            : showHelp
              ? 'In Chrome, open the ⋮ menu and choose “Install app” or “Add to Home screen”.'
              : 'Install the app for quick access, offline browsing and the same live catalogue.'}
        </p>
      </div>
      <div className="app-prompt__actions">
        {updating ? (
          <button type="button" className="btn btn--sm btn--gold" onClick={reload}>
            Reload
          </button>
        ) : installEvent ? (
          <button type="button" className="btn btn--sm btn--gold" onClick={install}>
            Install
          </button>
        ) : null}
        <button
          type="button"
          className="app-prompt__close"
          onClick={() => {
            setShowHelp(false);
            setInstallEvent(null);
            installRef.current = null;
            markInstallPromptSeen();
          }}
          aria-label="Dismiss"
        >
          <Icon name="close" size={16} />
        </button>
      </div>
    </aside>
  );
}
