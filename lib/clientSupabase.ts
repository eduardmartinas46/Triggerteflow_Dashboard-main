import { createClient } from '@supabase/supabase-js';

/**
 * Creates a dynamic Supabase client for connecting to a user's external Supabase project.
 * This is used for the "Bring Your Own Database" architecture where users provide
 * their own Supabase credentials to store their business data.
 * 
 * @param url - The user's Supabase project URL
 * @param anonKey - The user's Supabase anon/public key
 * @param userId - The authenticated user's ID for RLS context
 * @returns A configured Supabase client instance
 */
export function createClientSupabase(url: string, anonKey: string, userId?: string) {
    const client = createClient(url, anonKey, {
        auth: {
            persistSession: false, // Don't persist sessions for external databases
            autoRefreshToken: false,
            detectSessionInUrl: false
        }
    });

    // Set the user_id in the database session for RLS policies
    // This allows RLS policies to use current_setting('app.current_user_id')
    if (userId) {
        // We'll set this on each query using the client
        // Store it as a property on the client for easy access
        (client as any)._userId = userId;
    }

    return client;
}

/**
 * Helper to execute a query with user context set
 * This sets the app.current_user_id setting before executing the query
 */
export async function withUserContext<T>(
    client: any,
    callback: () => Promise<T>
): Promise<T> {
    const userId = client._userId;
    if (userId) {
        // Set the user context for this session
        await client.rpc('set_config', {
            setting: 'app.current_user_id',
            value: userId,
            is_local: true
        });
    }
    return callback();
}
