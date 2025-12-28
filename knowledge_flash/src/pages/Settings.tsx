import { useTranslation } from 'react-i18next';
import { Layout } from '../components/layout/Layout';
import { Globe, Check } from 'lucide-react';

const languages = [
    { code: 'en', name: 'English', nativeName: 'English' },
    { code: 'zh', name: 'Chinese', nativeName: '中文' },
];

export default function Settings() {
    const { t, i18n } = useTranslation();

    const changeLanguage = (lng: string) => {
        i18n.changeLanguage(lng);
    };

    return (
        <Layout>
            <div className="space-y-6 animate-in fade-in duration-500">
                <header>
                    <h2 className="text-2xl font-bold text-gray-900">{t('settings.title')}</h2>
                    <p className="text-gray-500">{t('settings.subtitle')}</p>
                </header>

                {/* Language Selector */}
                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center">
                            <Globe className="w-5 h-5 text-indigo-600" />
                        </div>
                        <div>
                            <h3 className="font-medium text-gray-900">{t('settings.language')}</h3>
                            <p className="text-sm text-gray-500">{t('settings.languageHint')}</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        {languages.map((lang) => (
                            <button
                                key={lang.code}
                                onClick={() => changeLanguage(lang.code)}
                                className={`
                                    p-4 rounded-xl border-2 text-left transition-all
                                    ${i18n.language === lang.code || i18n.language.startsWith(lang.code)
                                        ? 'border-indigo-500 bg-indigo-50'
                                        : 'border-gray-200 hover:border-gray-300'
                                    }
                                `}
                            >
                                <div className="flex items-center justify-between">
                                    <div>
                                        <div className="font-bold text-gray-900">{lang.nativeName}</div>
                                        <div className="text-sm text-gray-500">{lang.name}</div>
                                    </div>
                                    {(i18n.language === lang.code || i18n.language.startsWith(lang.code)) && (
                                        <Check className="w-5 h-5 text-indigo-600" />
                                    )}
                                </div>
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </Layout>
    );
}
