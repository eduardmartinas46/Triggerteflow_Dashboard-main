/**
 * Storage utilities for persisting tool data
 * Session storage: CSV data (cleared on browser close)
 * Local storage: Metrics, case statuses, preferences (persists)
 */

const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

interface StorageItem<T> {
    data: T;
    timestamp: number;
    expiresAt: number;
}

/**
 * Save data to session storage (cleared on browser close)
 */
export function saveToSession<T>(key: string, data: T): void {
    try {
        const item: StorageItem<T> = {
            data,
            timestamp: Date.now(),
            expiresAt: Date.now() + CACHE_DURATION
        };
        sessionStorage.setItem(key, JSON.stringify(item));
    } catch (error) {
        console.error('Failed to save to session storage:', error);
    }
}

/**
 * Get data from session storage
 */
export function getFromSession<T>(key: string): T | null {
    try {
        const item = sessionStorage.getItem(key);
        if (!item) return null;

        const parsed: StorageItem<T> = JSON.parse(item);

        // Check if expired
        if (Date.now() > parsed.expiresAt) {
            sessionStorage.removeItem(key);
            return null;
        }

        return parsed.data;
    } catch (error) {
        console.error('Failed to get from session storage:', error);
        return null;
    }
}

/**
 * Save data to local storage (persists across sessions)
 */
export function saveToLocal<T>(key: string, data: T, expiresInMs?: number): void {
    try {
        const item: StorageItem<T> = {
            data,
            timestamp: Date.now(),
            expiresAt: expiresInMs ? Date.now() + expiresInMs : Date.now() + CACHE_DURATION
        };
        localStorage.setItem(key, JSON.stringify(item));
    } catch (error) {
        console.error('Failed to save to local storage:', error);
    }
}

/**
 * Get data from local storage
 */
export function getFromLocal<T>(key: string): T | null {
    try {
        const item = localStorage.getItem(key);
        if (!item) return null;

        const parsed: StorageItem<T> = JSON.parse(item);

        // Check if expired
        if (Date.now() > parsed.expiresAt) {
            localStorage.removeItem(key);
            return null;
        }

        return parsed.data;
    } catch (error) {
        console.error('Failed to get from local storage:', error);
        return null;
    }
}

/**
 * Remove item from session storage
 */
export function removeFromSession(key: string): void {
    try {
        sessionStorage.removeItem(key);
    } catch (error) {
        console.error('Failed to remove from session storage:', error);
    }
}

/**
 * Remove item from local storage
 */
export function removeFromLocal(key: string): void {
    try {
        localStorage.removeItem(key);
    } catch (error) {
        console.error('Failed to remove from local storage:', error);
    }
}

/**
 * Clear all session storage
 */
export function clearSession(): void {
    try {
        sessionStorage.clear();
    } catch (error) {
        console.error('Failed to clear session storage:', error);
    }
}

/**
 * Clear all local storage
 */
export function clearLocal(): void {
    try {
        localStorage.clear();
    } catch (error) {
        console.error('Failed to clear local storage:', error);
    }
}

/**
 * Storage keys for different data types
 */
export const STORAGE_KEYS = {
    // Session storage (temporary)
    REIMBURSEMENT_CSV: 'reimbursement_csv_data',
    PROFIT_CSV: 'profit_csv_data',
    CONVERSION_CSV: 'conversion_csv_data',

    // Local storage (persistent)
    REIMBURSEMENT_RESULTS: 'reimbursement_results',
    PROFIT_RESULTS: 'profit_results',
    CONVERSION_RESULTS: 'conversion_results',
    DASHBOARD_METRICS: 'dashboard_metrics',
    CASE_STATUSES: 'case_statuses',
    USER_PREFERENCES: 'user_preferences',
    ACTION_ITEMS: 'action_items' // Persistent action items with completion tracking
} as const;
