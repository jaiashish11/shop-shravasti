import { useEffect, useRef, useState } from 'react';
import Icon from './Icons';
import { assistantGreeting, draftListing } from '../lib/listingAssistant';
import { photoToDataUrl, searchProductPhotos } from '../lib/photoSearch';

const QUICK_IDEAS = [
  'Hand-painted wooden Buddha wall hanging, about ₹499',
  'Cotton saree in maroon and gold, ₹1,200',
  'Fresh 500 g paneer pack',
  'Budget hotel room near Shravasti',
];

const formatField = (label, value) =>
  value ? (
    <div className="ai-draft__field">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  ) : null;

export default function AiListingAssistant({ categories, form, onApply, onPhoto, notify }) {
  const [messages, setMessages] = useState([{ id: 1, role: 'assistant', text: assistantGreeting }]);
  const [input, setInput] = useState('');
  const [draft, setDraft] = useState(null);
  const [lastNotes, setLastNotes] = useState('');
  const [photos, setPhotos] = useState([]);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [usingPhotoId, setUsingPhotoId] = useState('');
  const [applied, setApplied] = useState(false);
  const logRef = useRef(null);
  const nextId = useRef(2);

  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages]);

  const say = (text) => {
    const message = { id: nextId.current, role: 'assistant', text };
    nextId.current += 1;
    setMessages((current) => [...current, message]);
  };

  const send = (message) => {
    const text = String(message ?? input).trim();
    if (!text) return;

    const userMessage = { id: nextId.current, role: 'user', text };
    nextId.current += 1;
    setMessages((current) => [...current, userMessage]);
    setInput('');
    setApplied(false);
    setPhotos([]);
    setPhotoError('');

    try {
      const nextDraft = draftListing(text, {
        categories,
        fallbackCategory: form.category,
        previous: draft,
        previousNotes: lastNotes,
      });
      setDraft(nextDraft);
      setLastNotes(nextDraft.notes);
      say(nextDraft.reply);
    } catch (error) {
      say(error.message || 'I could not understand that. Try a few simple words.');
    }
  };

  const applyDraft = () => {
    if (!draft) return;
    onApply(draft.suggestions);
    setApplied(true);
    notify?.('Draft added to the form. Check the details, then publish.');
  };

  const findPhotos = async () => {
    if (!draft) return;
    setPhotoBusy(true);
    setPhotoError('');
    setPhotos([]);
    try {
      const categoryName =
        categories.find((category) => category.id === draft.suggestions.category)?.name || '';
      let items = await searchProductPhotos(draft.photoQuery || draft.suggestions.name, 8);
      if (!items.length) items = await searchProductPhotos(draft.suggestions.name, 8);
      if (!items.length && categoryName) items = await searchProductPhotos(categoryName, 8);
      setPhotos(items);
      if (!items.length) {
        setPhotoError(
          'No matching reference photos found. Try a simpler product name, or upload your own photo below.',
        );
      }
    } catch (error) {
      setPhotoError(error.message || 'Could not search for photos right now.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const usePhoto = async (photo) => {
    setUsingPhotoId(photo.id);
    setPhotoError('');
    try {
      const image = await photoToDataUrl(photo);
      onPhoto({ dataUrl: image.dataUrl, photo });
      notify?.('Photo added. Check the preview, then publish the product.');
    } catch (error) {
      setPhotoError(error.message || 'Could not use that photo. Try another one.');
    } finally {
      setUsingPhotoId('');
    }
  };

  const categoryName =
    categories.find((category) => category.id === draft?.suggestions.category)?.name || '';

  return (
    <section className="ai-listing" aria-label="AI listing assistant">
      <div className="ai-listing__head">
        <span className="ai-listing__icon" aria-hidden="true">
          <Icon name="sparkle" size={18} />
        </span>
        <div>
          <h3>AI listing assistant</h3>
          <p className="muted small">
            Turn rough notes into a product name, description and photo ideas. Runs in your
            browser — no sign-in or API key needed.
          </p>
        </div>
      </div>

      <div className="ai-listing__log" ref={logRef} role="log" aria-live="polite">
        {messages.map((message) => (
          <div key={message.id} className={`ai-msg ai-msg--${message.role}`}>
            {message.role === 'assistant' && (
              <span className="ai-msg__avatar" aria-hidden="true">
                <Icon name="sparkle" size={13} />
              </span>
            )}
            <p>{message.text}</p>
          </div>
        ))}
      </div>

      <div className="ai-listing__quick">
        {QUICK_IDEAS.map((idea) => (
          <button
            key={idea}
            type="button"
            className="ai-chip"
            onClick={() => send(idea)}
          >
            {idea}
          </button>
        ))}
      </div>

      <div className="ai-listing__composer">
        <input
          type="text"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              send();
            }
          }}
          placeholder="e.g. blue cotton kurta, hand block print, ₹899"
          aria-label="Describe the product for the assistant"
        />
        <button
          type="button"
          className="btn btn--primary btn--sm"
          onClick={() => send()}
          disabled={!input.trim()}
        >
          <Icon name="arrow" size={15} /> Ask
        </button>
      </div>

      {draft && (
        <div className="ai-draft">
          <div className="ai-draft__top">
            <div>
              <span className="ai-draft__eyebrow">Draft listing</span>
              <h4>{draft.suggestions.name}</h4>
            </div>
            <span className="ai-draft__category">{categoryName || 'Category'}</span>
          </div>

          <div className="ai-draft__fields">
            {formatField('Unit', draft.suggestions.unit)}
            {formatField('Price', draft.suggestions.price ? `₹${draft.suggestions.price}` : '')}
            {formatField('Colour', draft.suggestions.colour)}
            {formatField('Badge', draft.suggestions.badge)}
            {formatField('Emoji', draft.suggestions.emoji)}
          </div>

          <p className="ai-draft__desc">{draft.suggestions.description}</p>

          <div className="ai-draft__actions">
            <button type="button" className="btn btn--primary btn--sm" onClick={applyDraft}>
              <Icon name={applied ? 'check' : 'sparkle'} size={14} />
              {applied ? 'Draft applied' : 'Use this draft'}
            </button>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => send('another version, please')}
            >
              <Icon name="refresh" size={14} /> Another version
            </button>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={findPhotos}
              disabled={photoBusy}
            >
              <Icon name="image" size={14} />
              {photoBusy ? 'Searching photos…' : 'Find a photo'}
            </button>
          </div>

          {photoError && (
            <p className="ai-listing__error" role="alert">
              <Icon name="alert" size={13} /> {photoError}
            </p>
          )}

          {photos.length > 0 && (
            <div className="ai-photos">
              <div className="ai-photos__head">
                <strong>Reference photos</strong>
                <span>Wikimedia Commons · check the photo matches your product</span>
              </div>
              <ul className="ai-photos__grid">
                {photos.map((photo) => (
                  <li key={photo.id}>
                    <img src={photo.url} alt={photo.title} loading="lazy" />
                    <button
                      type="button"
                      className="ai-photos__use"
                      onClick={() => usePhoto(photo)}
                      disabled={usingPhotoId === photo.id}
                    >
                      {usingPhotoId === photo.id ? 'Adding…' : 'Use photo'}
                    </button>
                    <small title={`${photo.title} — ${photo.credit}`}>{photo.title}</small>
                    <span className="ai-photos__credit">{photo.credit}</span>
                    {photo.sourceUrl && (
                      <a href={photo.sourceUrl} target="_blank" rel="noreferrer">
                        Photo page
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
