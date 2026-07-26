import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import authEn from '../features/auth/locales/en.json';
import authVi from '../features/auth/locales/vi.json';
import dashboardEn from '../features/dashboard/locales/en.json';
import dashboardVi from '../features/dashboard/locales/vi.json';
import commonEn from '../locales/en.json';
import commonVi from '../locales/vi.json';

i18n.use(initReactI18next).init({
  resources: {
    en: {
      common: commonEn,
      auth: authEn,
      dashboard: dashboardEn,
    },
    vi: {
      common: commonVi,
      auth: authVi,
      dashboard: dashboardVi,
    },
  },
  lng: 'vi', // Default language set to Vietnamese
  fallbackLng: 'en',
  defaultNS: 'common',
  ns: ['common', 'auth', 'dashboard'],
  interpolation: {
    escapeValue: false, // React already escapes values
  },
});

export default i18n;
