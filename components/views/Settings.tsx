import React, { useState, useEffect } from 'react';
import { useSettings } from '../../contexts/SettingsContext';
import { Key, Database, Eye, EyeOff, Save, CheckCircle2, AlertCircle, Cloud, Loader2 } from 'lucide-react';

const Settings = () => {
    const { settings, updateSettings, hasOpenAIKey, hasSupabaseConfig, isSyncing } = useSettings();
    const [localSettings, setLocalSettings] = useState(settings);
    const [showKeys, setShowKeys] = useState({
        openai: false,
        supabaseKey: false,
    });
    const [saved, setSaved] = useState(false);

    // Update local state when settings change (e.g., loaded from DB)
    useEffect(() => {
        setLocalSettings(settings);
    }, [settings]);

    const handleSave = async () => {
        await updateSettings(localSettings);
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
    };

    const handleChange = (field: keyof typeof localSettings, value: string) => {
        setLocalSettings(prev => ({ ...prev, [field]: value }));
        setSaved(false);
    };

    return (
        <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
            <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Settings</h2>
                <p className="text-gray-500 dark:text-gray-400">
                    Configure your API keys and database connections. Settings sync across all your devices.
                </p>
            </div>

            {/* Branding Configuration */}
            <div className="bg-white dark:bg-brand-secondary rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm p-6">
                <div className="flex items-start gap-4 mb-6">
                    <div className="p-3 rounded-xl bg-gradient-to-br from-purple-500 to-pink-600 shadow-lg shadow-purple-500/20">
                        <Cloud size={24} className="text-white" />
                    </div>
                    <div className="flex-1">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">White-Label Branding</h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            Customize the dashboard with your client's company name for personalized demos.
                        </p>
                    </div>
                </div>

                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Company Name
                        </label>
                        <input
                            type="text"
                            value={localSettings.company_name}
                            onChange={(e) => handleChange('company_name', e.target.value)}
                            placeholder="e.g., Amazon Pros LLC"
                            className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-brand-blue/20 focus:border-brand-blue transition-all"
                        />
                        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                            This will appear in the sidebar as "TriggerTheFlow for [Company Name]"
                        </p>
                    </div>

                    {localSettings.company_name && (
                        <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700">
                            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">Preview:</p>
                            <div className="text-center">
                                <div className="text-lg font-bold text-brand-blue">TriggerTheFlow</div>
                                <div className="text-xs text-gray-500 dark:text-gray-400">for</div>
                                <div className="text-sm font-semibold text-gray-900 dark:text-white">{localSettings.company_name}</div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* OpenAI Configuration */}
            <div className="bg-white dark:bg-brand-secondary rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm p-6">
                <div className="flex items-start gap-4 mb-6">
                    <div className="p-3 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 shadow-lg shadow-green-500/20">
                        <Key size={24} className="text-white" />
                    </div>
                    <div className="flex-1">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">OpenAI API Key</h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            Required for Reimbursement Hunter, Profit Sentinel, and Conversion Scout analysis tools.
                        </p>
                    </div>
                    {hasOpenAIKey && (
                        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 text-sm font-medium">
                            <CheckCircle2 size={16} />
                            Configured
                        </div>
                    )}
                </div>

                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            API Key
                        </label>
                        <div className="relative">
                            <input
                                type={showKeys.openai ? 'text' : 'password'}
                                value={localSettings.openaiApiKey}
                                onChange={(e) => handleChange('openaiApiKey', e.target.value)}
                                placeholder="sk-proj-..."
                                className="w-full px-4 py-2.5 pr-12 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-brand-blue/20 focus:border-brand-blue transition-all font-mono text-sm"
                            />
                            <button
                                onClick={() => setShowKeys(prev => ({ ...prev, openai: !prev.openai }))}
                                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                            >
                                {showKeys.openai ? <EyeOff size={18} className="text-gray-400" /> : <Eye size={18} className="text-gray-400" />}
                            </button>
                        </div>
                        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                            Get your API key from{' '}
                            <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer" className="text-brand-blue hover:underline">
                                OpenAI Platform
                            </a>
                        </p>
                    </div>
                </div>
            </div>

            {/* Supabase Configuration */}
            <div className="bg-white dark:bg-brand-secondary rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm p-6">
                <div className="flex items-start gap-4 mb-6">
                    <div className="p-3 rounded-xl bg-gradient-to-br from-brand-blue to-brand-cyan shadow-lg shadow-brand-blue/20">
                        <Database size={24} className="text-white" />
                    </div>
                    <div className="flex-1">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">Your Supabase Database</h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            Connect to your personal Supabase project to view Weekly Reports from your n8n automations.
                        </p>
                    </div>
                    {hasSupabaseConfig && (
                        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 text-sm font-medium">
                            <CheckCircle2 size={16} />
                            Configured
                        </div>
                    )}
                </div>

                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Project URL
                        </label>
                        <input
                            type="text"
                            value={localSettings.clientSupabaseUrl}
                            onChange={(e) => handleChange('clientSupabaseUrl', e.target.value)}
                            placeholder="https://your-project.supabase.co"
                            className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-brand-blue/20 focus:border-brand-blue transition-all"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Anon/Public Key
                        </label>
                        <div className="relative">
                            <input
                                type={showKeys.supabaseKey ? 'text' : 'password'}
                                value={localSettings.clientSupabaseKey}
                                onChange={(e) => handleChange('clientSupabaseKey', e.target.value)}
                                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                                className="w-full px-4 py-2.5 pr-12 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-brand-blue/20 focus:border-brand-blue transition-all font-mono text-sm"
                            />
                            <button
                                onClick={() => setShowKeys(prev => ({ ...prev, supabaseKey: !prev.supabaseKey }))}
                                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                            >
                                {showKeys.supabaseKey ? <EyeOff size={18} className="text-gray-400" /> : <Eye size={18} className="text-gray-400" />}
                            </button>
                        </div>
                        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                            Find these in your Supabase project settings under API
                        </p>
                    </div>
                </div>
            </div>

            {/* Security Notice */}
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded-xl p-4">
                <div className="flex gap-3">
                    <Cloud size={20} className="text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                    <div className="text-sm text-blue-900 dark:text-blue-200">
                        <p className="font-medium mb-1">Your credentials sync across devices</p>
                        <p className="text-blue-700 dark:text-blue-300">
                            Settings are encrypted and stored securely in your account. Access them from any device by logging in. Only you can see your API keys.
                        </p>
                    </div>
                </div>
            </div>

            {/* Save Button */}
            <div className="flex justify-end">
                <button
                    onClick={handleSave}
                    disabled={isSyncing}
                    className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-brand-blue to-brand-cyan text-white font-semibold shadow-lg shadow-brand-blue/25 hover:shadow-brand-blue/40 active:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {isSyncing ? (
                        <>
                            <Loader2 size={20} className="animate-spin" />
                            Syncing...
                        </>
                    ) : saved ? (
                        <>
                            <CheckCircle2 size={20} />
                            Saved!
                        </>
                    ) : (
                        <>
                            <Save size={20} />
                            Save Settings
                        </>
                    )}
                </button>
            </div>
        </div>
    );
};

export default Settings;
