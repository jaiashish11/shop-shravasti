import { useEffect, useRef, useState } from 'react';
import Icon from './Icons';
import { getNativeAppInfo } from '../lib/nativeApp';
import { readJSON, writeJSON } from '../lib/storage';

const INSTALL_PROMPT_SEEN_KEY = 'install_prompt_seen';
const NATIVE_APP_VERSION_URL = '/app-version.json';
const APP_UPDATE_DISMISSED_KEY = 'ss_app_update_dismissed_code';
const markInstallPromptSeen = () => writeJSON(INSTALL_PROMPT_SEEN_KEY, true);

const isNewerVersion = (latest, current) => {
  const latestCode = Number(latest?.versionCode);
  const currentCode = Number(current?.versionCode);
  return Number.isFinite(latestCode) && Number.isFinite(currentCode) && latestCode > currentCode;
};

/**
 * PWA install + update affordance.
 * - In the Android app (Capacitor WebView) this checks /app-version.json and
 *   shows an "Update app" banner only when a newer APK version is published.
 * - In Chrome it offers a real PWA install button.
 */
export default function AppPrompt() {
  const [installEvent, setInstallEvent] = useState(null);
  const [updateWorker, setUpdateWorker] = useState(null);
  const [nativeUpdate, setNativeUpdate] = useState(null);
  const [showHelp, setShowHelp] = useState(false);
  const [standalone, setStandalone] = useState(false);
  const installRef = useRef(null);
  const registrationRef = useRef(null);
  const reloadingRef = useRef(false);
  const nativeApp = getNativeAppInfo();

  useEffect(() => {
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
      } else if (nativeVersionCode == null) {
        setShowHelp(true);
      }
    };

    const onControllerChange = () => {
      if (reloadingRef.current) window.location.reload();
    };

    let onUpdateFound;
    let cancelled = false;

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

    // Native Android app: compare installed version against the live manifest.
    if (nativeVersionCode != null) {
      const checkNativeUpdate = async () => {
        try {
          const res = await fetch(`${NATIVE_APP_VERSION_URL}?t=${Date.now()}`, {
            cache: 'no-store',
            headers: { 'cache-control': 'no-cache', pragma: 'no-cache' },
          });
          if (!res.ok) return;
          const latest = await res.json();
          const dismissed = Number(readJSON(APP_UPDATE_DISMISSED_KEY, 0));
          if (!cancelled && isNewerVersion(latest, nativeApp) && dismissed !== Number(latest.versionCode)) {
            setNativeUpdate(latest);
          }
        } catch {
          // Stay silent when offline or when the manifest is unavailable.
        }
      };
      checkNativeUpdate();
      const timer = window.setInterval(checkNativeUpdate, 15 * 60 * 1000);
      const onVisible = () => {
        if (document.visibilityState === 'visible') checkNativeUpdate();
      };
      document.addEventListener('visibilitychange', onVisible);
      return () => {
        cancelled = true;
        window.clearInterval(timer);
        document.removeEventListener('visibilitychange', onVisible);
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
    }

    return () => {
      cancelled = true;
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
  }, [nativeVersionCode]);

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

  const dismissNativeUpdate = () => {
    if (nativeUpdate?.versionCode) writeJSON(APP_UPDATE_DISMISSED_KEY, Number(nativeUpdate.versionCode));
    setNativeUpdate(null);
  };

  if (nativeVersionCode != null) {
    if (!nativeUpdate) return null;
    return (
      <aside className="app-prompt app-prompt--update" role="status" aria-live="polite">
        <span className="app-prompt__icon" aria-hidden="true">
          <Icon name="download" size={19} />
        </span>
        <div className="app-prompt__copy">
          <strong>{nativeUpdate.title || 'New app update available'}</strong>
          <p>
            {nativeUpdate.notes || 'A newer version of Shop Shravasti is ready.'}
            {nativeUpdate.versionName ? ` (v${nativeUpdate.versionName})` : ''}
          </p>
        </div>
        <div className="app-prompt__actions">
          <a
            className="btn btn--sm btn--gold"
            href={(nativeUpdate.downloadUrl || '/apk/shop-shravasti.bin') + '?v=' + (nativeUpdate.versionCode || Date.now())}
            download="Shop-Shravasti.apk"
          >
            Update app
          </a>
          <button
            type="button"
            className="app-prompt__close"
            onClick={dismissNativeUpdate}
            aria-label="Dismiss update"
          >
            <Icon name="close" size={16} />
          </button>
        </div>
      </aside>
    );
  }

  if (standalone) return null;
  if (!installEvent && !updateWorker && !showHelp) return null;

  const updating = Boolean(updateWorker);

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
              ? 'In Chrome, open the menu and choose "Install app" or "Add to Home screen".'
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
