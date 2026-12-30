import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getHomeBanners, saveHomeBanners } from '../lib/homeBanners';
import {
  getStoreSettings,
  getStoreUpiId,
  getStoreUpiQr,
  loadStoreSettings,
  saveHomeDeliveryEnabled,
  savePrepaidUpiEnabled,
  saveUpiDetails,
  subscribeStoreSettings,
} from '../lib/storeSettings';

const StoreSettingsContext = createContext(null);

export function StoreSettingsProvider({ children }) {
  const [settings, setSettings] = useState(getStoreSettings);

  useEffect(() => {
    const unsubscribe = subscribeStoreSettings(setSettings);
    const refresh = () => void loadStoreSettings();
    refresh();
    const timer = window.setInterval(refresh, 15000);
    const onFocus = () => refresh();
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      unsubscribe();
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const setDeliveryEnabled = useCallback(async (enabled) => {
    await saveHomeDeliveryEnabled(enabled);
    return Boolean(enabled);
  }, []);

  const updateHomeBanners = useCallback(async (banners) => {
    await saveHomeBanners(banners);
    return getHomeBanners(getStoreSettings());
  }, []);

  const setPrepaidUpiEnabled = useCallback(async (enabled) => {
    await savePrepaidUpiEnabled(enabled);
    return Boolean(enabled);
  }, []);

  const updateUpiDetails = useCallback(async (details) => saveUpiDetails(details), []);

  const value = useMemo(
    () => ({
      settings,
      deliveryEnabled: settings.deliveryEnabled !== false,
      setDeliveryEnabled,
      prepaidUpiEnabled: settings.prepaidUpiEnabled !== false,
      setPrepaidUpiEnabled,
      upiId: getStoreUpiId(),
      upiQr: getStoreUpiQr(),
      setUpiDetails: updateUpiDetails,
      homeBanners: getHomeBanners(settings, settings.deliveryEnabled !== false),
      setHomeBanners: updateHomeBanners,
    }),
    [settings, setDeliveryEnabled, setPrepaidUpiEnabled, updateUpiDetails, updateHomeBanners],
  );

  return (
    <StoreSettingsContext.Provider value={value}>
      {children}
    </StoreSettingsContext.Provider>
  );
}

export function useStoreSettings() {
  const context = useContext(StoreSettingsContext);
  if (!context) {
    throw new Error('useStoreSettings must be used within StoreSettingsProvider');
  }
  return context;
}
