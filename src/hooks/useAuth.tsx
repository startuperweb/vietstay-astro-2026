import React, { createContext, useContext, useEffect } from 'react';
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

// Keep track of initialization so we only fetch session once across all mounted Providers
let isInitialized = false;

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Read from global store
  const user = useStore($user);
  const session = useStore($session);
  const profile = useStore($profile);
  const loading = useStore($authLoading);

  const fetchProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();

      if (error) {
        console.error('Error fetching profile:', error);
        return null;
      }
      return data;
    } catch (error) {
      console.error('Error in fetchProfile:', error);
      return null;
    }
  };

  const refreshProfile = async () => {
    const currentUser = $user.get();
    if (currentUser) {
      const profileData = await fetchProfile(currentUser.id);
      $profile.set(profileData);
    }
  };

  useEffect(() => {
    if (isInitialized) return; // Prevent multiple mounts from doing duplicate work
    isInitialized = true;

    const getInitialSession = async () => {
      console.log('useAuth (Global): Fetching initial session...');
      const { data: { session: initialSession } } = await supabase.auth.getSession();

      $session.set(initialSession);
      $user.set(initialSession?.user ?? null);

      if (initialSession?.user) {
        const profileData = await fetchProfile(initialSession.user.id);
        $profile.set(profileData);
      }

      $authLoading.set(false);
    };

    getInitialSession();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, newSession) => {
      console.log('useAuth (Global): Auth state change event:', event);
      $session.set(newSession);
      $user.set(newSession?.user ?? null);

      if (newSession?.user) {
        const profileData = await fetchProfile(newSession.user.id);
        $profile.set(profileData);
      } else {
        $profile.set(null);
      }

      $authLoading.set(false);
    });

    return () => {
      subscription.unsubscribe();
      isInitialized = false; // Reset if the entire app unmounts
    };
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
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