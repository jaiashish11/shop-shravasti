import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { CategoriesProvider } from './context/CategoriesContext';
import { LanguageProvider } from './context/LanguageContext';
import { ProductsProvider } from './context/ProductsContext';
import { StoreSettingsProvider } from './context/StoreSettingsContext';
import { ToastProvider } from './context/ToastContext';
import { startOrdersSync } from './lib/orders';
import './styles/base.css';
import './styles/layout.css';
import './styles/shop.css';
import './styles/admin.css';
import './styles/flipkart.css';
import './styles/app-shell.css';
import './styles/seo.css';
import './styles/header-responsive.css';
import './styles/search-features.css';

startOrdersSync();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', { scope: '/', updateViaCache: 'none' })
      .then((registration) => registration.update())
      .catch(() => {
        /* PWA caching is optional; the store still works without it. */
      });

    let refreshed = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshed) return;
      refreshed = true;
      window.location.reload();
    });
  });
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <StoreSettingsProvider>
            <LanguageProvider>
              <CategoriesProvider>
                <ProductsProvider>
                  <CartProvider>
                    <App />
                  </CartProvider>
                </ProductsProvider>
              </CategoriesProvider>
            </LanguageProvider>
          </StoreSettingsProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
