/**
 * Voice search: uses Android's native SpeechRecognizer inside the installed
 * app (via the ShopShravastiNative JS bridge) and the Web Speech API in the
 * browser. Both request microphone access from the device before listening.
 */

export const VOICE_LANGUAGES = {
  en: 'en-IN',
  hi: 'hi-IN',
  th: 'th-TH',
  si: 'si-LK',
};

export function getNativeBridge() {
  if (typeof window === 'undefined') return null;
  return window.ShopShravastiNative || null;
}

export function isNativeVoiceAvailable() {
  try {
    return Boolean(getNativeBridge()?.isVoiceAvailable?.());
  } catch {
    return false;
  }
}

export function isVoiceSupported() {
  return (
    isNativeVoiceAvailable() ||
    (typeof window !== 'undefined' &&
      Boolean(window.SpeechRecognition || window.webkitSpeechRecognition))
  );
}

export function openDeviceSettings() {
  try {
    getNativeBridge()?.openAppSettings?.();
    return true;
  } catch {
    return false;
  }
}

function describeSpeechError(error) {
  const code = typeof error === 'string' ? error : error?.error || '';
  if (code === 'not-allowed' || code === 'service-not-allowed' || code === 'PERMISSION_DENIED') {
    return 'Microphone access was blocked. Allow microphone permission for Shop Shravasti, then try again.';
  }
  if (code === 'no-speech' || code === 'NO_MATCH') {
    return 'We did not hear anything. Tap the mic and speak a product name.';
  }
  if (code === 'network' || code === 'NETWORK') {
    return 'Voice recognition needs an internet connection. Please type your search instead.';
  }
  if (code === 'audio-capture' || code === 'RECORD_AUDIO_DENIED') {
    return 'No microphone is available. Allow microphone permission in Android Settings and try again.';
  }
  return 'Voice search could not start. Please try again or type your search.';
}

/**
 * Start listening. Returns a controller with `stop()`.
 * Callbacks: onPartial(text), onResult(text), onError(message), onEnd().
 */
export function startVoiceSearch({ language = 'en', onPartial, onResult, onError, onEnd } = {}) {
  const locale = VOICE_LANGUAGES[language] || 'en-IN';

  if (isNativeVoiceAvailable()) {
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      try {
        delete window.ShopShravastiVoiceCallback;
      } catch {
        window.ShopShravastiVoiceCallback = undefined;
      }
      onEnd?.();
    };
    window.ShopShravastiVoiceCallback = {
      onPartial: (text) => {
        if (!finished && text) onPartial?.(String(text));
      },
      onResult: (text) => {
        if (finished) return;
        const value = String(text || '').trim();
        finish();
        if (value) onResult?.(value);
        else onError?.('We did not catch that. Please try again.');
      },
      onError: (message) => {
        if (finished) return;
        finish();
        onError?.(describeSpeechError(message));
      },
    };
    try {
      getNativeBridge().startVoiceRecognition(locale);
    } catch (error) {
      finish();
      onError?.(describeSpeechError(error));
    }
    return { stop: () => {
      try {
        getNativeBridge().stopVoiceRecognition();
      } catch {
        /* no-op */
      }
      finish();
    } };
  }

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    onError?.('Voice search is not available in this browser. Use Chrome or the Shop Shravasti app, or type your search.');
    onEnd?.();
    return { stop: () => {} };
  }

  let recognition;
  try {
    recognition = new SpeechRecognition();
  } catch {
    onError?.('Voice search could not start. Please type your search instead.');
    onEnd?.();
    return { stop: () => {} };
  }

  let finished = false;
  let finalText = '';
  const finish = () => {
    if (finished) return;
    finished = true;
    onEnd?.();
  };

  recognition.lang = locale;
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 3;

  recognition.onresult = (event) => {
    let interim = '';
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const transcript = event.results[i]?.[0]?.transcript || '';
      if (event.results[i]?.isFinal) finalText += `${transcript} `;
      else interim += transcript;
    }
    const display = (finalText || interim).trim();
    if (display) onPartial?.(display);
  };
  recognition.onerror = (event) => {
    finish();
    onError?.(describeSpeechError(event));
  };
  recognition.onend = () => {
    const value = finalText.trim();
    finish();
    if (value) onResult?.(value);
  };

  try {
    recognition.start();
  } catch {
    finish();
    onError?.('Voice search could not start. Please try again.');
  }

  return {
    stop: () => {
      try {
        recognition.stop();
      } catch {
        finish();
      }
    },
  };
}
