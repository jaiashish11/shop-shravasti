import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';
import Icon from './Icons';

export default function BottomNav() {
  const { user } = useAuth();
  const { count } = useCart();
  const { t } = useLanguage();

  const items = [
    {
      to: '/',
      end: true,
      icon: 'home',
      label: t('appnav.home', null, 'Home'),
    },
    {
      to: '/shop',
      icon: 'grid',
      label: t('appnav.shop', null, 'Shop'),
    },
    {
      to: '/cart',
      icon: 'cart',
      label: t('appnav.cart', null, 'Cart'),
      badge: count,
    },
    {
      to: user ? '/account' : '/login',
      icon: 'user',
      label: user
        ? t('appnav.account', null, 'Account')
        : t('header.login', null, 'Login'),
    },
    {
      to: '/admin',
      icon: 'chart',
      label: t('footer.admin', null, 'Admin'),
    },
  ];

  return (
    <nav className="app-bottom-nav" aria-label={t('appnav.label', null, 'Quick navigation')}>
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) =>
            `app-bottom-nav__item${isActive ? ' is-active' : ''}`
          }
        >
          <span className="app-bottom-nav__icon">
            <Icon name={item.icon} size={21} />
            {item.badge > 0 && (
              <span className="app-bottom-nav__badge">{item.badge > 9 ? '9+' : item.badge}</span>
            )}
          </span>
          <span className="app-bottom-nav__label">{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
