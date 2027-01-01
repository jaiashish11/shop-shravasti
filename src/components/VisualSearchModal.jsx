import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useProducts } from '../context/ProductsContext';
import { openDeviceSettings } from '../lib/voiceSearch';
import { saveVisualResults, searchByImage } from '../lib/visualSearch';
import Icon from './Icons';
import ProductCard from './ProductCard';

const MAX_PREVIEW_SIZE = 560;

function compressCanvasToDataUrl(canvas) {
  const scale = Math.min(1, MAX_PREVIEW_SIZE / Math.max(canvas.width, canvas.height));
  const out = document.createElement('canvas');
  out.width = Math.max(1, Math.round(canvas.width * scale));
  out.height = Math.max(1, Math.round(canvas.height * scale));
  const ctx = out.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.drawImage(canvas, 0, 0, out.width, out.height);
  return out.toDataURL('image/jpeg', 0.82);
}

export default function VisualSearchModal({ open, onClose }) {
  const { visibleProducts: products } = useProducts();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const galleryRef = useRef(null);
  const cameraFileRef = useRef(null);

  const [cameraState, setCameraState] = useState('idle'); // idle | requesting | ready | denied | unsupported
  const [cameraError, setCameraError] = useState('');
  const [preview, setPreview] = useState('');
  const [searchSource, setSearchSource] = useState(null);
  const [status, setStatus] = useState('idle'); // idle | searching | done | error
  const [results, setResults] = useState([]);
  const [barcode, setBarcode] = useState('');
  const [error, setError] = useState('');
  const [facingMode, setFacingMode] = useState('environment');

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    stopCamera();
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraState('unsupported');
      return;
    }
    setCameraState('requesting');
    setCameraError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: facingMode }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setCameraState('ready');
    } catch (err) {
      setCameraState('denied');
      setCameraError(
        err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError'
          ? t('visual.cameraDenied')
          : t('visual.cameraUnavailable'),
      );
    }
  }, [facingMode, stopCamera, t]);

  useEffect(() => {
    if (!open) {
      stopCamera();
      return undefined;
    }
    startCamera();
    return () => stopCamera();
  }, [open, startCamera, stopCamera]);

  const reset = () => {
    setPreview('');
    setSearchSource(null);
    setResults([]);
    setBarcode('');
    setError('');
    setStatus('idle');
  };

  const runSearch = async (source, previewDataUrl) => {
    setPreview(previewDataUrl);
    setSearchSource(source);
    setStatus('searching');
    setError('');
    setResults([]);
    setBarcode('');
    try {
      const outcome = await searchByImage(source, products, { limit: 16 });
      setResults(outcome.matches);
      setBarcode(outcome.barcode || '');
      setStatus('done');
      stopCamera();
    } catch (err) {
      setStatus('error');
      setError(err?.message || t('visual.searchFailed'));
    }
  };

  const captureFrame = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = compressCanvasToDataUrl(canvas);
    // Search the original frame for the best quality; keep the preview for UI.
    void runSearch(canvas, dataUrl);
  };

  const handleFile = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!/^image\//i.test(file.type)) {
      setStatus('error');
      setError(t('visual.invalidFile'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      void runSearch(file, dataUrl);
    };
    reader.onerror = () => {
      setStatus('error');
      setError(t('visual.searchFailed'));
    };
    reader.readAsDataURL(file);
  };

  const viewAllInShop = () => {
    const token = saveVisualResults(
      results.map((match) => match.product.id),
      preview,
    );
    onClose?.();
    navigate(`/shop?visual=${encodeURIComponent(token)}`);
  };

  if (!open) return null;

  return (
    <div className="search-overlay" role="dialog" aria-modal="true" aria-label={t('visual.title')}>
      <div className="search-sheet visual-sheet">
        <div className="search-sheet__head">
          <strong>
            <Icon name="camera" size={18} /> {t('visual.title')}
          </strong>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t('visual.close')}>
            <Icon name="close" size={18} />
          </button>
        </div>

        {status === 'done' ? (
          <div className="visual-results">
            <div className="visual-results__head">
              {preview && <img src={preview} alt={t('visual.yourPhoto')} className="visual-results__thumb" />}
              <div>
                <strong>
                  <Icon name="sparkle" size={16} /> {t('visual.similar')}
                </strong>
                <p className="muted small">
                  {t('visual.resultCount', { count: results.length })}
                  {barcode ? ` · Barcode: ${barcode}` : ''}
                </p>
                <div className="visual-results__actions">
                  <button type="button" className="btn btn--outline btn--sm" onClick={reset}>
                    <Icon name="camera" size={14} /> {t('visual.scanAgain')}
                  </button>
                  {results.length > 0 && (
                    <button type="button" className="btn btn--primary btn--sm" onClick={viewAllInShop}>
                      {t('visual.viewInShop')} <Icon name="arrow" size={14} />
                    </button>
                  )}
                </div>
              </div>
            </div>
            {results.length > 0 ? (
              <div className="visual-results__grid">
                {results.slice(0, 8).map(({ product, score }) => (
                  <div key={product.id} className="visual-results__item">
                    <ProductCard product={product} />
                    <span className="visual-results__match">
                      {Math.round(score * 100)}% {t('visual.match')}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="muted">{t('visual.noMatch')}</p>
            )}
          </div>
        ) : status === 'searching' ? (
          <div className="visual-state">
            {preview && <img src={preview} alt={t('visual.yourPhoto')} className="visual-state__preview" />}
            <div className="visual-spinner" aria-hidden="true" />
            <strong>{t('visual.searching')}</strong>
            <p className="muted small">{t('visual.searchingHint')}</p>
          </div>
        ) : (
          <>
            <div className="visual-viewfinder">
              {cameraState === 'ready' ? (
                <video ref={videoRef} playsInline muted autoPlay className="visual-viewfinder__video" />
              ) : (
                <div className="visual-viewfinder__fallback">
                  <Icon name="camera" size={40} />
                  <p>
                    {cameraState === 'requesting'
                      ? t('visual.requesting')
                      : cameraError || t('visual.cameraIntro')}
                  </p>
                  {cameraState === 'denied' && (
                    <button type="button" className="btn btn--outline btn--sm" onClick={startCamera}>
                      <Icon name="refresh" size={14} /> {t('visual.retryCamera')}
                    </button>
                  )}
                </div>
              )}
              <div className="visual-viewfinder__frame" aria-hidden="true" />
              {cameraState === 'ready' && (
                <button
                  type="button"
                  className="visual-viewfinder__flip"
                  onClick={() => setFacingMode((mode) => (mode === 'environment' ? 'user' : 'environment'))}
                  aria-label={t('visual.flipCamera')}
                >
                  <Icon name="refresh" size={18} />
                </button>
              )}
            </div>

            {status === 'error' && (
              <div className="form-alert" role="alert">
                <Icon name="alert" size={17} /> {error}
              </div>
            )}

            <p className="muted small visual-sheet__hint">{t('visual.hint')}</p>

            <div className="visual-sheet__actions">
              {cameraState === 'ready' ? (
                <button type="button" className="btn btn--primary" onClick={captureFrame}>
                  <Icon name="camera" size={17} /> {t('visual.capture')}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => cameraFileRef.current?.click()}
                >
                  <Icon name="camera" size={17} /> {t('visual.takePhoto')}
                </button>
              )}
              <button
                type="button"
                className="btn btn--outline"
                onClick={() => galleryRef.current?.click()}
              >
                <Icon name="upload" size={16} /> {t('visual.upload')}
              </button>
            </div>

            <input
              ref={galleryRef}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={handleFile}
              aria-label={t('visual.upload')}
            />
            <input
              ref={cameraFileRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              onChange={handleFile}
              aria-label={t('visual.takePhoto')}
            />

            {(cameraState === 'denied' || cameraState === 'unsupported') && (
              <div className="visual-sheet__footer">
                <button type="button" className="text-link" onClick={() => openDeviceSettings()}>
                  <Icon name="settings" size={14} /> {t('visual.openSettings')}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
