import { Link } from 'react-router-dom';
import { useCategories } from '../context/CategoriesContext';
import { useLanguage } from '../context/LanguageContext';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { isNativeAndroidApp } from '../lib/nativeApp';
import { store } from '../data/store';
import BrandMark from './BrandMark';
import Icon from './Icons';

export default function Footer() {
  const { categories } = useCategories();
  const { t, categoryName } = useLanguage();
  const { deliveryEnabled, prepaidUpiEnabled } = useStoreSettings();
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Link to="/" className="brand brand--footer">
            <BrandMark size={52} />
            <span className="brand__copy">
              <span className="brand__name">Shop Shravasti</span>
              <span className="brand__hindi">{store.hindiName}</span>
            </span>
          </Link>
          <p>{t('footer.about')}</p>
          <div className="footer-badges">
            <span>
              <Icon name={deliveryEnabled ? 'clock' : 'pin'} size={15} />{' '}
              {deliveryEnabled
                ? t('footer.delivery', { time: store.deliveryPromise })
                : 'Store pickup in Katra Bazar'}
            </span>
            <span>
              <Icon name="shield" size={15} /> {t('footer.secure')}
            </span>
          </div>
        </div>

        <div className="footer-col">
          <h3>{t('footer.shopBy')}</h3>
          <ul>
            {categories.map((category) => (
              <li key={category.id}>
                <Link to={`/shop?category=${category.id}`}>{categoryName(category)}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="footer-col">
          <h3>{t('footer.account')}</h3>
          <ul>
            <li>
              <Link to="/account">{t('footer.myAccount')}</Link>
            </li>
            <li>
              <Link to="/orders">{t('footer.myOrders')}</Link>
            </li>
            <li>
              <Link to="/track">{t('footer.track')}</Link>
            </li>
            <li>
              <Link to="/signup">{t('footer.create')}</Link>
            </li>
            <li>
              <Link to="/cart">{t('footer.cart')}</Link>
            </li>
          </ul>
        </div>

        <div className="footer-col">
          <h3>Shop near me</h3>
          <ul>
            <li><Link to="/shop?area=Shravasti%20City">Shravasti City</Link></li>
            <li><Link to="/shop?area=Ikauna">Ikauna</Link></li>
            <li><Link to="/shop?area=Bhinga">Bhinga</Link></li>
            <li><Link to="/shop?area=Balrampur">Balrampur</Link></li>
            <li><Link to="/shop?area=Bahraich">Bahraich</Link></li>
            <li><Link to="/shop?category=hotel">Hotel booking in Shravasti</Link></li>
            <li><Link to="/shop?category=realestate">Real estate in Shravasti</Link></li>
          </ul>
        </div>

        <div className="footer-col footer-col--contact">
          <h3>{t('footer.visit')}</h3>
          <p>
            <a href={store.mapsUrl} target="_blank" rel="noreferrer">
              <Icon name="pin" size={15} /> {store.address}
            </a>
          </p>
          <p>
            <a href={`tel:${store.phoneHref}`}>
              <Icon name="phone" size={15} /> {store.phone}
            </a>
          </p>
          <p>
            <a href={`mailto:${store.email}`}>
              <Icon name="mail" size={15} /> {store.email}
            </a>
          </p>
          <p>
            <a href={store.whatsappUrl} target="_blank" rel="noreferrer">
              <Icon name="whatsapp" size={15} /> {t('footer.chat')}
            </a>
          </p>
          <p className="muted">
            <Icon name="clock" size={15} /> {store.hours}
          </p>
          <p>
            <a
              className="footer-directions"
              href={store.mapsUrl}
              target="_blank"
              rel="noreferrer"
            >
              {t('footer.directions')} <Icon name="arrow" size={13} />
            </a>
          </p>
        </div>
      </div>

      <div className="container footer-legal">
        <p>
          <Icon name="shield" size={15} /> Your data stays with Shop Shravasti. We
          follow India&rsquo;s DPDP Act, 2023 and IT Rules, 2021.
        </p>
        <p className="footer-legal__links">
          {!isNativeAndroidApp() && (
            <button
              type="button"
              className="footer-install"
              onClick={() => window.dispatchEvent(new Event('shop:install-app'))}
            >
              <Icon name="upload" size={14} /> Install app
            </button>
          )}
          <span aria-hidden="true">┬╖</span>
          <Link to="/privacy">Privacy Policy</Link>
          <span aria-hidden="true">┬╖</span>
          <Link to="/data-security">User Data Security</Link>
        </p>
      </div>

      <div className="container footer-bottom">
        <p>{t('footer.made', { year })}</p>
        <p className="footer-bottom__links">
          {prepaidUpiEnabled && <span>UPI</span>}
          <span>{t('footer.cod')}</span>
          <Link to="/privacy">Privacy</Link>
          <Link to="/data-security">Data security</Link>
        </p>
      </div>
    </footer>
  );
}
