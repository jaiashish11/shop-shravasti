import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useCategories } from '../context/CategoriesContext';
import { useLanguage } from '../context/LanguageContext';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { useToast } from '../context/ToastContext';
import { store } from '../data/store';
import { initials } from '../lib/format';
import { getNativeAppInfo } from '../lib/nativeApp';
import { readJSON, writeJSON } from '../lib/storage';
import BrandMark from './BrandMark';
import CategoryIcon from './CategoryIcon';
import Icon from './Icons';
import LanguageSwitcher from './LanguageSwitcher';
import VisualSearchModal from './VisualSearchModal';
import VoiceSearchModal from './VoiceSearchModal';

const AREA_KEY = 'ss_area';
const APP_VERSION_URL = '/app-version.json';
const APP_UPDATE_DISMISSED_KEY = 'ss_app_update_dismissed_code';

function withVersion(url, versionCode) {
  const base = String(url || store.appDownloadUrl);
  const separator = base.includes('?') ? '&' : '?';
  return `${base}${separator}v=${versionCode || Date.now()}`;
}

function useNativeAppUpdate() {
  const nativeApp = getNativeAppInfo();
  const nativeVersionCode = nativeApp?.versionCode ?? null;
  const [update, setUpdate] = useState(null);

  useEffect(() => {
    if (nativeVersionCode == null) return undefined;
    let cancelled = false;
    const check = async () => {
      try {
        const res = await fetch(`${APP_VERSION_URL}?t=${Date.now()}`, {
          cache: 'no-store',
          headers: { 'cache-control': 'no-cache', pragma: 'no-cache' },
        });
        if (!res.ok) return;
        const latest = await res.json();
        const latestCode = Number(latest?.versionCode);
        const dismissed = Number(readJSON(APP_UPDATE_DISMISSED_KEY, 0));
        if (!cancelled && Number.isFinite(latestCode) && latestCode > nativeVersionCode && dismissed !== latestCode) {
          setUpdate(latest);
        } else if (!cancelled && Number.isFinite(latestCode) && latestCode <= nativeVersionCode) {
          setUpdate(null);
        }
      } catch {
        /* offline / no manifest */
      }
    };
    check();
    const timer = window.setInterval(check, 15 * 60 * 1000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') check();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [nativeVersionCode]);

  const dismiss = () => {
    if (update?.versionCode) writeJSON(APP_UPDATE_DISMISSED_KEY, Number(update.versionCode));
    setUpdate(null);
  };

  return { nativeApp, update, dismiss };
}

export default function Header() {
  const { user } = useAuth();
  const { count } = useCart();
  const { categories } = useCategories();
  const { t, categoryName } = useLanguage();
  const { deliveryEnabled } = useStoreSettings();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const { nativeApp, update } = useNativeAppUpdate();
  const [query, setQuery] = useState('');
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [visualOpen, setVisualOpen] = useState(false);
  const [area, setArea] = useState(() => {
    try {
      return localStorage.getItem(AREA_KEY) || store.areas[0];
    } catch {
      return store.areas[0];
    }
  });

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setQuery(params.get('q') || '');
  }, [location.search]);

  const submitSearch = (event) => {
    event.preventDefault();
    const q = query.trim();
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
  };

  const searchFromVoice = (text) => {
    const q = String(text || '').trim();
    setQuery(q);
    if (q) navigate(`/shop?q=${encodeURIComponent(q)}`);
  };

  const changeArea = (event) => {
    const next = event.target.value;
    setArea(next);
    try {
      localStorage.setItem(AREA_KEY, next);
    } catch {
      /* no-op */
    }
    notify(t('header.nowDelivering', { area: next }));
  };

  return (
    <>
    <header className="site-header">
      <div className="announcement">
        <div className="container announcement__inner">
          <p>
            <Icon name={deliveryEnabled ? 'clock' : 'pin'} size={14} />{' '}
            {t('announce.delivery', { time: store.deliveryPromise })}
          </p>
          <p className="announcement__mid">
            <Icon name="leaf" size={14} />{' '}
            {t('announce.free', { amount: store.freeDeliveryAbove })}
          </p>
          <div className="announcement__right">
            {nativeApp ? (
              update ? (
                <span className="announcement__update">
                  <span className="announcement__update-label">
                    {update.title || 'New version available'}
                    {update.versionName ? ` v${update.versionName}` : ''}
                  </span>
                  <a
                    className="announcement__app announcement__app--update"
                    href={withVersion(
                      update.downloadUrl ||
                        'https://raw.githubusercontent.com/jaiashish11/shop-shravasti/main/apk-release/shop-shravasti.apk',
                      update.versionCode,
                    )}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Update Shop Shravasti app"
                  >
                    <Icon name="download" size={13} />
                    <span>Update app</span>
                  </a>
                </span>
              ) : null
            ) : (
              <a
                className="announcement__app"
                href={store.appDownloadUrl}
                download="Shop-Shravasti.apk"
                aria-label={t('announce.downloadApp')}
              >
                <Icon name="download" size={13} />
                <span>{t('announce.getApp')}</span>
              </a>
            )}
            <p className="announcement__contact">
              <a href={`tel:${store.phoneHref}`}>
                <Icon name="phone" size={14} /> {store.phone}
              </a>
              <a
                className="announcement__wa"
                href={store.whatsappUrl}
                target="_blank"
                rel="noreferrer"
              >
                <Icon name="whatsapp" size={14} /> WhatsApp
              </a>
            </p>
            <LanguageSwitcher />
          </div>
        </div>
      </div>

      <div className="header-main">
        <div className="container header-main__inner">
          <Link to="/" className="brand" aria-label="Shop Shravasti home">
            <BrandMark size={46} />
            <span className="brand__copy">
              <span className="brand__name">Shop Shravasti</span>
              <span className="brand__hindi">{store.hindiName}</span>
            </span>
          </Link>

          <label className="location">
            <span className="location__icon" aria-hidden="true">
              <Icon name="pin" size={18} />
            </span>
            <span className="location__copy">
              <span className="location__label">{t('header.deliverTo')}</span>
              {deliveryEnabled ? (
                <select
                  value={area}
                  onChange={changeArea}
                  aria-label={t('header.chooseArea')}
                  className="location__select"
                >
                  {store.areas.map((option) => (
                    <option key={option} value={option}>
                      {option}, Shravasti
                    </option>
                  ))}
                </select>
              ) : (
                <span className="location__select">Katra Bazar, Shravasti</span>
              )}
            </span>
            <Icon name="chevron" size={14} className="location__chevron" />
          </label>

          <form className="search" role="search" onSubmit={submitSearch}>
            <Icon name="search" size={19} className="search__icon" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('header.searchPlaceholder')}
              aria-label="Search products"
              className="search__input"
            />
            <button
              type="button"
              className="search__tool search__tool--voice"
              onClick={() => setVoiceOpen(true)}
              aria-label={t('header.searchByVoice')}
              title={t('header.searchByVoice')}
            >
              <Icon name="mic" size={18} />
            </button>
            <button
              type="button"
              className="search__tool search__tool--camera"
              onClick={() => setVisualOpen(true)}
              aria-label={t('header.searchByPhoto')}
              title={t('header.searchByPhoto')}
            >
              <Icon name="camera" size={18} />
            </button>
            <button type="submit" className="search__submit" aria-label="Search">
              <Icon name="arrow" size={18} />
            </button>
          </form>

          <nav className="header-actions" aria-label="Account and cart">
            <a
              href={store.whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="header-action header-action--wa"
              aria-label={`Chat with us on WhatsApp at ${store.phone}`}
            >
              <Icon name="whatsapp" size={20} />
              <span className="header-action__text">WhatsApp</span>
            </a>
            <Link to="/track" className="header-action header-action--track">
              <Icon name="truck" size={20} />
              <span>{t('header.track')}</span>
            </Link>
            {user ? (
              <Link to="/account" className="header-action">
                <span className="avatar avatar--sm">{initials(user.name)}</span>
                <span className="header-action__text">{user.name.split(' ')[0]}</span>
              </Link>
            ) : (
              <Link to="/login" className="header-action">
                <Icon name="user" size={20} />
                <span>{t('header.login')}</span>
              </Link>
            )}
            <Link to="/cart" className="cart-button" aria-label={`${t('header.cart')} (${count})`}>
              <Icon name="cart" size={21} />
              <span>{t('header.cart')}</span>
              {count > 0 && <span className="cart-button__count">{count}</span>}
            </Link>
          </nav>
        </div>
      </div>

      <nav className="category-nav" aria-label="Product categories">
        <div className="container category-nav__inner">
          <NavLink to="/shop" end className="category-nav__link">
            <span aria-hidden="true">🧺</span> {t('header.allProducts')}
          </NavLink>
          {categories.map((category) => (
            <NavLink
              key={category.id}
              to={`/shop?category=${category.id}`}
              className={({ isActive }) =>
                `category-nav__link${
                  isActive && location.search.includes(category.id) ? ' is-active' : ''
                }`
              }
            >
              <CategoryIcon category={category} className="category-nav__icon" /> {categoryName(category)}
            </NavLink>
          ))}
        </div>
      </nav>
    </header>
    <VoiceSearchModal
      open={voiceOpen}
      onClose={() => setVoiceOpen(false)}
      onResult={searchFromVoice}
    />
    <VisualSearchModal open={visualOpen} onClose={() => setVisualOpen(false)} />
    </>
  );
}
