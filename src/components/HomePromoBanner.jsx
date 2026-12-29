import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStoreSettings } from '../context/StoreSettingsContext';
import Icon from './Icons';

const SLIDE_MS = 4800;

function BannerAction({ banner, className, children }) {
  const link = String(banner.link || '').trim();
  if (/^https?:\/\//i.test(link)) {
    return (
      <a href={link} target="_blank" rel="noreferrer" className={className}>
        {children}
      </a>
    );
  }
  if (link.startsWith('/')) {
    return (
      <Link to={link} className={className}>
        {children}
      </Link>
    );
  }
  return <span className={className}>{children}</span>;
}

/**
 * Flipkart-style floating offer poster above "Shop By Category".
 * Seller manages up to 3 slides (image, headline, offer text, CTA, link) in
 * Admin → Seller → Home banners. Slides auto-rotate and support touch swipe in
 * the PWA / Android app.
 */
export default function HomePromoBanner() {
  const { homeBanners } = useStoreSettings();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef(null);
  const count = homeBanners.length;

  const next = useCallback(() => {
    setActive((index) => (count > 1 ? (index + 1) % count : 0));
  }, [count]);

  const prev = useCallback(() => {
    setActive((index) => (count > 1 ? (index - 1 + count) % count : 0));
  }, [count]);

  useEffect(() => {
    setActive((index) => (index >= count ? 0 : index));
  }, [count]);

  useEffect(() => {
    if (paused || count < 2) return undefined;
    const timer = window.setInterval(next, SLIDE_MS);
    return () => window.clearInterval(timer);
  }, [paused, count, next]);

  if (count === 0) return null;
  const slide = homeBanners[Math.min(active, count - 1)];

  const onTouchStart = (event) => {
    touchX.current = event.touches?.[0]?.clientX ?? null;
  };
  const onTouchEnd = (event) => {
    const start = touchX.current;
    touchX.current = null;
    if (start == null) return;
    const end = event.changedTouches?.[0]?.clientX ?? start;
    if (Math.abs(end - start) < 40) return;
    if (end < start) next();
    else prev();
  };

  return (
    <div
      className="promo-banner"
      role="region"
      aria-roledescription="carousel"
      aria-label="Offers and featured products"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <div className={`promo-banner__slide promo-banner--${slide.theme || 'green'}`}>
        <BannerAction banner={slide} className="promo-banner__hit">
          {slide.image ? (
            <>
              <img
                src={slide.image}
                alt={slide.title || 'Shop Shravasti offer'}
                className="promo-banner__image"
              />
              {(slide.eyebrow || slide.title || slide.cta) && (
                <span className="promo-banner__caption">
                  {slide.eyebrow && <small>{slide.eyebrow}</small>}
                  {slide.title && <strong>{slide.title}</strong>}
                  {slide.cta && <span className="promo-banner__cta-tag">{slide.cta}</span>}
                </span>
              )}
            </>
          ) : (
            <span className="promo-banner__copy">
              <span className="promo-banner__eyebrow">{slide.eyebrow}</span>
              <span className="promo-banner__title">{slide.title}</span>
              <span className="promo-banner__subtitle">{slide.subtitle}</span>
              {slide.cta && (
                <span className="promo-banner__cta">
                  {slide.cta} <Icon name="arrow" size={13} />
                </span>
              )}
            </span>
          )}
        </BannerAction>
      </div>

      {count > 1 && (
        <>
          <button
            type="button"
            className="promo-banner__arrow promo-banner__arrow--prev"
            onClick={prev}
            aria-label="Previous offer"
          >
            <Icon name="chevron" size={16} />
          </button>
          <button
            type="button"
            className="promo-banner__arrow promo-banner__arrow--next"
            onClick={next}
            aria-label="Next offer"
          >
            <Icon name="chevron" size={16} />
          </button>
          <div className="promo-banner__dots" aria-label="Choose offer">
            {homeBanners.map((item, index) => (
              <button
                key={item.id || index}
                type="button"
                className={`promo-banner__dot${index === active ? ' is-active' : ''}`}
                onClick={() => setActive(index)}
                aria-label={`Show offer ${index + 1}: ${item.title}`}
                aria-current={index === active ? 'true' : undefined}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
