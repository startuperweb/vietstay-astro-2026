import { atom, map } from 'nanostores';
import type { User, Session } from '@supabase/supabase-js';

export interface Profile {
    id: string;
    user_id: string;
    full_name: string | null;
    avatar_url: string | null;
    phone_number: string | null;
    role: 'tenant' | 'admin' | null;
    created_at: string;
    updated_at: string;
}

// Basic bootstrap from window if available (Fixing BUG-11)
const initialAuth = typeof window !== 'undefined' ? (window as any).__INITIAL_AUTH__ : null;

export const $user = atom<User | null>(initialAuth?.user ?? null);
export const $session = atom<Session | null>(initialAuth ?? null);
export const $profile = atom<Profile | null>(null);
export const $authLoading = atom<boolean>(true); // Must remain true until profile is fetched to prevent BUG-04
