import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import enTranslation from '../locales/en/translation.json';
import zhTranslation from '../locales/zh/translation.json';

i18n
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
        resources: {
            en: { translation: enTranslation },
            zh: { translation: zhTranslation },
        },
        fallbackLng: 'zh',
        detection: {
            order: ['localStorage', 'navigator'],
            caches: ['localStorage'],
            lookupLocalStorage: 'i18n-lang',
        },
        interpolation: {
            escapeValue: false, // React already handles XSS
        },
        react: {
            useSuspense: false, // Using synchronous imports, no Suspense needed
        },
    });

export default i18n;
