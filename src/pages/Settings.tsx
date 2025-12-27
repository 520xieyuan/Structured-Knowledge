import { useState } from 'react';
import { useStore, type AIProvider } from '../store/useStore';
import { Layout } from '../components/layout/Layout';
import { Save, Key, Server, Bot } from 'lucide-react';

export default function Settings() {
    const aiSettings = useStore((state) => state.aiSettings);
    const updateAISettings = useStore((state) => state.updateAISettings);

    const [provider, setProvider] = useState<AIProvider>(aiSettings.provider);
    const [apiKey, setApiKey] = useState(aiSettings.apiKey);
    const [baseUrl, setBaseUrl] = useState(aiSettings.baseUrl || '');
    const [modelName, setModelName] = useState(aiSettings.modelName || '');
    const [isSaved, setIsSaved] = useState(false);

    const handleSave = () => {
        updateAISettings({
            provider,
            apiKey,
            baseUrl: provider === 'custom' ? baseUrl : undefined,
            modelName
        });
        setIsSaved(true);
        setTimeout(() => setIsSaved(false), 2000);
    };

    return (
        <Layout>
            <div className="space-y-6 animate-in fade-in duration-500">
                <header>
                    <h2 className="text-2xl font-bold text-gray-900">Settings</h2>
                    <p className="text-gray-500">Configure your AI provider.</p>
                </header>

                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-6">
                    {/* Provider Selector */}
                    <div className="space-y-2">
                        <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                            <Bot className="w-4 h-4" /> AI Provider
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                            {(['openai', 'gemini', 'custom'] as const).map((p) => (
                                <button
                                    key={p}
                                    onClick={() => setProvider(p)}
                                    className={`
                    py-2 rounded-lg text-sm font-medium border transition-colors
                    ${provider === p
                                            ? 'bg-indigo-50 border-indigo-500 text-indigo-700'
                                            : 'border-gray-200 text-gray-600 hover:bg-gray-50'}
                  `}
                                >
                                    {p === 'openai' ? 'OpenAI' : p === 'gemini' ? 'Google Gemini' : 'Custom / Domestic'}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Configuration Fields */}
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                                <Key className="w-4 h-4" /> API Key
                            </label>
                            <input
                                type="password"
                                value={apiKey}
                                onChange={(e) => setApiKey(e.target.value)}
                                placeholder={provider === 'openai' ? 'sk-...' : 'Your API Key'}
                                className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                            />
                            <p className="text-xs text-gray-400">
                                Stored locally in your browser. Never sent to our servers.
                            </p>
                        </div>

                        {provider === 'custom' && (
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                                    <Server className="w-4 h-4" /> Base URL
                                </label>
                                <input
                                    type="text"
                                    value={baseUrl}
                                    onChange={(e) => setBaseUrl(e.target.value)}
                                    placeholder="e.g., https://api.deepseek.com/v1"
                                    className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                                />
                            </div>
                        )}

                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-gray-700">Model Name (Optional)</label>
                            <input
                                type="text"
                                value={modelName}
                                onChange={(e) => setModelName(e.target.value)}
                                placeholder={
                                    provider === 'openai' ? 'gpt-3.5-turbo' :
                                        provider === 'gemini' ? 'gemini-pro' : 'deepseek-chat'
                                }
                                className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-gray-700">Output Language</label>
                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    onClick={() => updateAISettings({ language: 'zh' })}
                                    className={`py-2 rounded-lg border text-sm font-medium transition-colors ${aiSettings.language === 'zh' ? 'bg-indigo-50 border-indigo-500 text-indigo-700' : 'hover:bg-gray-50'}`}
                                >
                                    🇨🇳 Chinese (中文)
                                </button>
                                <button
                                    onClick={() => updateAISettings({ language: 'en' })}
                                    className={`py-2 rounded-lg border text-sm font-medium transition-colors ${aiSettings.language === 'en' ? 'bg-indigo-50 border-indigo-500 text-indigo-700' : 'hover:bg-gray-50'}`}
                                >
                                    🇺🇸 English
                                </button>
                            </div>
                        </div>
                    </div>

                    <button
                        onClick={handleSave}
                        className="w-full py-3 bg-indigo-600 text-white rounded-lg font-bold hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-200"
                    >
                        {isSaved ? 'Saved!' : 'Save Configuration'}
                        {!isSaved && <Save className="w-5 h-5" />}
                    </button>
                </div>
            </div>
        </Layout>
    );
}
