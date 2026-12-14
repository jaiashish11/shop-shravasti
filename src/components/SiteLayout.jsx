import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import AppPrompt from './AppPrompt';
import BottomNav from './BottomNav';
import Footer from './Footer';
import Header from './Header';
import Icon from './Icons';
import { store } from '../data/store';

function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }, [pathname, search]);
  return null;
}

export default function SiteLayout() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <ScrollToTop />
      <Header />
      <AppPrompt />
      <main id="main">
        <Outlet />
      </main>
      <a
        className="whatsapp-fab"
        href={store.whatsappUrl}
        target="_blank"
        rel="noreferrer"
        aria-label={`Chat with Shop Shravasti on WhatsApp at ${store.phone}`}
      >
        <Icon name="whatsapp" size={26} />
        <span>WhatsApp</span>
      </a>
      <BottomNav />
      <Footer />
    </>
  );
}
