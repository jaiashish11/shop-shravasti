import { useEffect, useRef, useState } from 'react';
import Icon from './Icons';
import { formatDataSize, imageFileToDataUrl } from '../lib/image';

/**
 * Image picker used by the seller and admin product forms.
 * Supports a real file upload (compressed to a data URL) or a pasted image URL.
 */
export default function ImageField({
  value,
  onChange,
  label = 'Product photo',
  alt = 'Product preview',
  uploadAria = 'Upload product photo',
  urlAria = 'Product image URL',
  hint = 'Upload a clear photo. JPG, PNG or WebP up to 15 MB; it is compressed for the store.',
  maxSize,
  targetBytes,
  format,
}) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [size, setSize] = useState(0);
  const [isUrl, setIsUrl] = useState(() => Boolean(value) && !String(value).startsWith('data:'));

  useEffect(() => {
    if (value && !String(value).startsWith('data:')) setIsUrl(true);
  }, [value]);

  const pickFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const result = await imageFileToDataUrl(file, {
        ...(maxSize ? { maxSize } : {}),
        ...(targetBytes ? { targetBytes } : {}),
        ...(format ? { format } : {}),
      });
      onChange(result.dataUrl);
      setSize(result.bytes);
      setIsUrl(false);
    } catch (err) {
      setError(err.message || 'Could not process that image.');
    } finally {
      setBusy(false);
    }
  };

  const changeUrl = (event) => {
    onChange(event.target.value.trim());
    setIsUrl(true);
    setSize(0);
  };

  const clear = () => {
    onChange('');
    setSize(0);
    setIsUrl(false);
    setError('');
  };

  return (
    <div className="field image-field">
      <span>{label}</span>

      <div className="image-field__body">
        <div className={`image-field__preview${value ? ' has-image' : ''}`}>
          {value ? (
            <img src={value} alt={alt} />
          ) : (
            <span aria-hidden="true">
              <Icon name="image" size={26} />
            </span>
          )}
        </div>

        <div className="image-field__controls">
          <div className="image-field__buttons">
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => inputRef.current?.click()}
              disabled={busy}
            >
              <Icon name="camera" size={15} />
              {busy ? 'Compressing…' : value ? 'Replace photo' : 'Upload photo'}
            </button>
            {value && (
              <button
                type="button"
                className="text-button text-button--danger"
                onClick={clear}
              >
                Remove
              </button>
            )}
          </div>

          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            onChange={pickFile}
            className="sr-only"
            aria-label={uploadAria}
          />

          <div className="image-field__url">
            <span className="image-field__or">or paste an image link</span>
            <input
              type="text"
              inputMode="url"
              value={isUrl ? value : ''}
              onChange={changeUrl}
              placeholder="https://example.com/product.jpg"
              aria-label={urlAria}
            />
          </div>

          {value && !isUrl && size > 0 && (
            <span className="image-field__meta">
              <Icon name="check" size={13} /> Photo ready · {formatDataSize(size)} · press Save
              to apply
            </span>
          )}
          {value && isUrl && (
            <span className="image-field__meta">
              <Icon name="check" size={13} /> Image link added
            </span>
          )}
        </div>
      </div>

      {error ? (
        <span className="image-field__error" role="alert">
          <Icon name="alert" size={13} /> {error}
        </span>
      ) : (
        <span className="field__hint">{hint}</span>
      )}
    </div>
  );
}
