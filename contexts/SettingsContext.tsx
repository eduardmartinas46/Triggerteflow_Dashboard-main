import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { supabase } from '../lib/supabase';

interface UserSettings {
    openaiApiKey: string;
    clientSupabaseUrl: string;
    clientSupabaseKey: string;
    theme: 'light' | 'dark';
    company_name: string;
}

interface SettingsContextType {
    settings: UserSettings;
    updateSettings: (newSettings: Partial<UserSettings>) => Promise<void>;
    toggleTheme: () => void;
    hasOpenAIKey: boolean;
    hasSupabaseConfig: boolean;
    isLoading: boolean;
    isSyncing: boolean;
}

const defaultSettings: UserSettings = {
    openaiApiKey: '',
    clientSupabaseUrl: '',
    clientSupabaseKey: '',
    theme: 'light',
    company_name: '',
};

const STORAGE_KEY = 'user_settings';

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
    const { user } = useAuth();
    const [settings, setSettings] = useState<UserSettings>(defaultSettings);
    const [isLoading, setIsLoading] = useState(true);
    const [isSyncing, setIsSyncing] = useState(false);

    // Apply theme side-effect
    useEffect(() => {
        if (settings.theme === 'dark') {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    }, [settings.theme]);

    // Load settings from database when user logs in
    useEffect(() => {
        const loadSettings = async () => {
            if (!user) {
                // User logged out, clear settings (maybe keep theme?)
                // Actually, if we clear settings, we might revert to light mode.
                // Let's check local storage for unauthenticated preference if we wanted, 
                // but for now, default to defaultSettings (Light).
                setSettings(defaultSettings);
                localStorage.removeItem(STORAGE_KEY);
                setIsLoading(false);
                return;
            }

            setIsLoading(true);

            try {
                // Try localStorage first (instant)
                const cached = localStorage.getItem(STORAGE_KEY);
                if (cached) {
                    const parsed = JSON.parse(cached);
                    // Ensure theme exists in cached data
                    if (!parsed.theme) parsed.theme = 'light';
                    setSettings(parsed);
                }

                // Then fetch from database (authoritative source)
                const { data, error } = await supabase
                    .from('user_settings')
                    .select('*')
                    .eq('user_id', user.id)
                    .single();

                if (error && error.code !== 'PGRST116') {
                    // PGRST116 = no rows found, which is fine for new users
                    console.error('Failed to load settings from database:', error);
                    setIsLoading(false);
                    return;
                }

                if (data) {
                    // Use DB theme if present, otherwise preserve local theme (or default to light)
                    // This prevents resetting to light if the 'theme' column is missing in DB
                    let themeToUse: 'light' | 'dark' = 'light';

                    if (data.theme === 'dark' || data.theme === 'light') {
                        themeToUse = data.theme;
                    } else if (settings.theme) {
                        themeToUse = settings.theme;
                    }

                    const dbSettings: UserSettings = {
                        openaiApiKey: data.openai_api_key || '',
                        clientSupabaseUrl: data.client_supabase_url || '',
                        clientSupabaseKey: data.client_supabase_key || '',
                        theme: themeToUse,
                        company_name: data.company_name || '',
                    };
                    setSettings(dbSettings);
                    localStorage.setItem(STORAGE_KEY, JSON.stringify(dbSettings));
                }
            } catch (err) {
                console.error('Error loading settings:', err);
            } finally {
                setIsLoading(false);
            }
        };

        loadSettings();
    }, [user]);

    const updateSettings = async (newSettings: Partial<UserSettings>) => {
        if (!user) {
            console.warn('Cannot save settings: user not logged in');
            return;
        }

        const updated = { ...settings, ...newSettings };

        // Update local state immediately (optimistic update)
        setSettings(updated);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));

        // Sync to database in background
        setIsSyncing(true);
        try {
            // First, try to update existing row
            const { error: updateError } = await supabase
                .from('user_settings')
                .update({
                    openai_api_key: updated.openaiApiKey,
                    client_supabase_url: updated.clientSupabaseUrl,
                    client_supabase_key: updated.clientSupabaseKey,
                    theme: updated.theme,
                    company_name: updated.company_name,
                    updated_at: new Date().toISOString(),
                })
                .eq('user_id', user.id);

            // If update failed because row doesn't exist, insert it
            if (updateError && updateError.code === 'PGRST116') {
                const { error: insertError } = await supabase
                    .from('user_settings')
                    .insert({
                        user_id: user.id,
                        openai_api_key: updated.openaiApiKey,
                        client_supabase_url: updated.clientSupabaseUrl,
                        client_supabase_key: updated.clientSupabaseKey,
                        theme: updated.theme,
                        company_name: updated.company_name,
                        created_at: new Date().toISOString(),
                        updated_at: new Date().toISOString(),
                    });

                if (insertError) {
                    console.error('Failed to insert settings to database:', insertError);
                    throw insertError;
                }
            } else if (updateError) {
                console.error('Failed to update settings in database:', updateError);
                throw updateError;
            }

            console.log('✅ Settings saved successfully to database');
        } catch (err) {
            console.error('Error syncing settings:', err);
            // Don't revert local state - user can try saving again
        } finally {
            setIsSyncing(false);
        }
    };

    const toggleTheme = () => {
        const newTheme = settings.theme === 'light' ? 'dark' : 'light';
        updateSettings({ theme: newTheme });
    };

    const hasOpenAIKey = settings.openaiApiKey.length > 0;
    const hasSupabaseConfig = settings.clientSupabaseUrl.length > 0 && settings.clientSupabaseKey.length > 0;

    const value = {
        settings,
        updateSettings,
        toggleTheme,
        hasOpenAIKey,
        hasSupabaseConfig,
        isLoading,
        isSyncing,
    };

    return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
    const context = useContext(SettingsContext);
    if (context === undefined) {
        throw new Error('useSettings must be used within a SettingsProvider');
    }
    return context;
}
