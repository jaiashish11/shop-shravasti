import { Link } from 'react-router-dom';
import BrandMark from './BrandMark';
import Icon from './Icons';

export default function AuthShell({ eyebrow, title, subtitle, children, footer }) {
  return (
    <div className="auth-page">
      <aside className="auth-aside">
        <div className="auth-aside__pattern" aria-hidden="true" />
        <Link to="/" className="brand brand--light">
          <BrandMark size={48} />
          <span className="brand__copy">
            <span className="brand__name">Shop Shravasti</span>
            <span className="brand__hindi">श्रावस्ती की अपनी दुकान</span>
          </span>
        </Link>

        <div className="auth-aside__body">
          <p className="eyebrow eyebrow--light">स्वागत है · Welcome</p>
          <h2>From our shelves to your doorstep, with a little Shravasti warmth.</h2>
          <ul>
            <li>
              <Icon name="clock" size={18} /> 15-minute delivery across town
            </li>
            <li>
              <Icon name="package" size={18} /> Save addresses &amp; reorder in a tap
            </li>
            <li>
              <Icon name="truck" size={18} /> Live tracking on every order
            </li>
          </ul>
        </div>

        <div className="auth-aside__quote">
          <span aria-hidden="true">“</span>
          <p>
            Here in Shravasti, the guest is God. We built this store the same way —
            with care, patience and a little extra.
          </p>
          <small>The Shop Shravasti team</small>
        </div>
      </aside>

      <main className="auth-main">
        <div className="auth-card">
          <p className="eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          {subtitle && <p className="auth-card__sub">{subtitle}</p>}
          {children}
          {footer && <div className="auth-card__footer">{footer}</div>}
        </div>
        <p className="auth-note">
          <Icon name="shield" size={14} /> Your details are stored securely on this
          device to keep checkout simple.
        </p>
      </main>
    </div>
  );
}
