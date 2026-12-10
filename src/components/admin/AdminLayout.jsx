import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import BrandMark from '../BrandMark';
import Icon from '../Icons';
import { adminLogout } from '../../lib/admin';

const navItems = [
  { to: '/admin', label: 'Dashboard', icon: 'chart', end: true },
  { to: '/admin/seller', label: 'Seller panel', icon: 'sparkle' },
  { to: '/admin/orders', label: 'Orders', icon: 'package' },
  { to: '/admin/products', label: 'Products', icon: 'grid' },
  { to: '/admin/customers', label: 'Customers', icon: 'users' },
];

const titles = {
  '/admin': ['Store overview', 'A live pulse of Shop Shravasti'],
  '/admin/seller': ['Seller panel', 'List products and run every order'],
  '/admin/orders': ['Orders', 'Accept, dispatch and track every delivery'],
  '/admin/products': ['Products', 'Prices, stock and the store catalogue'],
  '/admin/customers': ['Customers', 'Accounts created on this store device'],
};

export default function AdminLayout({ children, onLogout }) {
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const title =
    titles[location.pathname] ||
    (location.pathname.startsWith('/admin/orders/')
      ? ['Order details', 'Customer, items and delivery actions']
      : ['Store admin', 'Shop Shravasti']);

  const handleLogout = () => {
    adminLogout();
    onLogout();
  };

  return (
    <div className={`admin-shell${menuOpen ? ' admin-shell--open' : ''}`}>
      <aside className="admin-sidebar">
        <Link to="/admin" className="admin-brand" onClick={() => setMenuOpen(false)}>
          <BrandMark size={42} />
          <span>
            <strong>Shop Shravasti</strong>
            <small>Store admin</small>
          </span>
        </Link>

        <nav className="admin-nav" aria-label="Admin sections">
          <p>Manage</p>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => (isActive ? 'is-active' : '')}
              onClick={() => setMenuOpen(false)}
            >
              <Icon name={item.icon} size={18} />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="admin-sidebar__foot">
          <Link to="/" className="admin-store-link">
            <Icon name="home" size={16} /> View store
          </Link>
          <button type="button" className="admin-store-link" onClick={handleLogout}>
            <Icon name="logout" size={16} /> Log out
          </button>
          <p>Admin session expires after 8 hours.</p>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <button
            type="button"
            className="admin-menu-btn"
            onClick={() => setMenuOpen((value) => !value)}
            aria-label="Toggle admin menu"
          >
            <Icon name="grid" size={20} />
          </button>
          <div>
            <h1>{title[0]}</h1>
            <p>{title[1]}</p>
          </div>
          <span className="admin-chip">
            <span aria-hidden="true">A</span> admin
          </span>
        </header>

        <div className="admin-content">{children}</div>
      </div>
      {menuOpen && (
        <button
          type="button"
          className="admin-scrim"
          aria-label="Close menu"
          onClick={() => setMenuOpen(false)}
        />
      )}
    </div>
  );
}
