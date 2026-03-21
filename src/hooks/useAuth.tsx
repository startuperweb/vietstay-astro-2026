import React, { createContext, useContext } from 'react';
import { useStore } from '@nanostores/react';
import type { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { $user, $session, $profile, $authLoading, type Profile } from '@/store/authStore';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  isAdmin: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Pure readers from the global Nano Stores.
  // Auth initialization happens once at module-level in authStore.ts,
  // NOT here. This prevents the Supabase getSession() deadlock when
  // multiple Astro islands each mount their own AuthProvider.
  const user = useStore($user);
  const session = useStore($session);
  const profile = useStore($profile);
  const loading = useStore($authLoading);

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  const refreshProfile = async () => {
    const currentUser = $user.get();
    if (currentUser) {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('user_id', currentUser.id)
          .maybeSingle();
        if (!error) {
          $profile.set(data as Profile | null);
        }
      } catch (err) {
        console.error('refreshProfile error:', err);
      }
    }
  };

  const isAdmin = profile?.role === 'admin';

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        loading,
        isAdmin,
        signOut,
        refreshProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};