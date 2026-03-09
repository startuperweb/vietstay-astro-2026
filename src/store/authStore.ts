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

export const $user = atom<User | null>(null);
export const $session = atom<Session | null>(null);
export const $profile = atom<Profile | null>(null);
export const $authLoading = atom<boolean>(true);
