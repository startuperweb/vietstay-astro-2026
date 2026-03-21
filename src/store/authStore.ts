import { atom } from 'nanostores';
import type { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

export interface Profile {
    id: string;
    user_id: string;
    full_name: string | null;
    avatar_url: string | null;
    phone_number: string | null;
    role: 'tenant' | 'admin' | null;
    preferred_language: string | null;
    created_at: string;
    updated_at: string;
}

// --- Nano Stores (shared across all Astro islands) ---
export const $user = atom<User | null>(null);
export const $session = atom<Session | null>(null);
export const $profile = atom<Profile | null>(null);
export const $authLoading = atom<boolean>(true);

// --- Module-level singleton initialization ---
// This runs EXACTLY ONCE when the module is first imported.
// 
// CRITICAL: We use ONLY onAuthStateChange (no getSession()).
// Supabase JS v2 fires INITIAL_SESSION as the first event from onAuthStateChange,
// making getSession() redundant. Calling both simultaneously causes an internal
// deadlock in the Supabase client's auth lock mechanism.
//
// CRITICAL: We do NOT await inside the onAuthStateChange callback.
// The callback is invoked synchronously during internal Supabase processing.
// If we await (e.g., fetchProfile), it blocks the internal event loop,
// preventing getSession() and other auth operations from resolving.
let _isInitialized = false;

function fetchProfileInBackground(userId: string) {
    console.log('authStore: Fetching profile for user', userId);
    supabase
        .from('profiles')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle()
        .then(({ data, error }) => {
            if (error) {
                console.error('authStore: Error fetching profile:', error);
                $profile.set(null);
            } else {
                console.log('authStore: Profile fetched, role:', data?.role);
                $profile.set(data as Profile | null);
            }
            // Auth is fully loaded only AFTER profile is fetched
            console.log('authStore: Auth fully loaded.');
            $authLoading.set(false);
        }, (err: any) => {
            console.error('authStore: fetchProfile exception:', err);
            $profile.set(null);
            $authLoading.set(false);
        });
}

export function initAuth() {
    if (_isInitialized) {
        console.log('authStore: Already initialized, skipping.');
        return;
    }
    _isInitialized = true;
    console.log('authStore: Initializing auth (singleton)...');

    // Failsafe timeout - if nothing resolves in 10s, force loading off
    const timeoutId = setTimeout(() => {
        if ($authLoading.get()) {
            console.warn('authStore: Initialization timeout (10s). Forcing authLoading to false.');
            $authLoading.set(false);
        }
    }, 10000);

    // ONLY use onAuthStateChange. It fires INITIAL_SESSION first.
    // This avoids the getSession() + onAuthStateChange deadlock.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
        // NOTE: This callback is NOT async. We never await inside it.
        // This prevents blocking Supabase's internal auth event processing.
        console.log('authStore: Auth state change:', event, '| has session:', !!session);

        $session.set(session);
        $user.set(session?.user ?? null);

        if (session?.user) {
            // Fire-and-forget: fetch profile in background
            // authLoading will be set to false AFTER profile loads
            fetchProfileInBackground(session.user.id);
        } else {
            $profile.set(null);
            $authLoading.set(false);
        }

        clearTimeout(timeoutId);
    });
}

// Auto-initialize when this module is loaded in the browser
if (typeof window !== 'undefined') {
    initAuth();
}
