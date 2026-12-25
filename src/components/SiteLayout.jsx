import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { usePrivateSeo } from '../lib/seo';
import AppPrompt from './AppPrompt';
import BottomNav from './BottomNav';
import Footer from './Footer';
import Header from './Header';

function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }, [pathname, search]);
  return null;
}

export default function SiteLayout() {
  const { pathname } = useLocation();
  usePrivateSeo(pathname);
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
      <BottomNav />
      <Footer />
    </>
  );
}
