import { Layout } from '../components/layout/Layout';
import { Settings as SettingsIcon } from 'lucide-react';

export default function Settings() {
    return (
        <Layout>
            <div className="space-y-6 animate-in fade-in duration-500">
                <header>
                    <h2 className="text-2xl font-bold text-gray-900">Settings</h2>
                    <p className="text-gray-500">Application preferences.</p>
                </header>

                <div className="bg-white p-8 rounded-xl border border-gray-200 shadow-sm text-center">
                    <div className="w-16 h-16 bg-gray-100 rounded-full mx-auto flex items-center justify-center mb-4">
                        <SettingsIcon className="w-8 h-8 text-gray-400" />
                    </div>
                    <h3 className="text-lg font-medium text-gray-900">Coming Soon</h3>
                    <p className="text-sm text-gray-500 mt-2">
                        More settings options will be available in future updates.
                    </p>
                </div>
            </div>
        </Layout>
    );
}
