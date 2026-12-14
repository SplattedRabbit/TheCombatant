/**
 * @module    AuthContext
 * @summary   React Context and Hook for Supabase Authentication (Google OAuth, Session State, User Profiles).
 */

import React, { createContext, useContext, useEffect, useState } from 'react';
import type { User, Session } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '../services/supabase/supabaseClient.ts';
import type { ProfileRow } from '../services/supabase/database.types.ts';
import { storageService } from '../services/storage/StorageService.ts';
import { characterService } from '../services/character/CharacterService.ts';
import { getState, isHostSession } from '../../js/state.js';
import { logger } from '../utils/logger';

export interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: ProfileRow | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isConfigured: boolean;
  signInWithGoogle: () => Promise<{ error: Error | null }>;
  signOut: () => Promise<{ error: Error | null }>;
  refreshProfile: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const isConfigured = isSupabaseConfigured();

  const inFlightProfileUserId = React.useRef<string | null>(null);

  const fetchProfile = async (authUser: User) => {
    if (!authUser || !authUser.id) return;
    if (inFlightProfileUserId.current === authUser.id) return;
    inFlightProfileUserId.current = authUser.id;

    try {
      logger.log(`%c[AuthContext] Fetching profile for user: ${authUser.email} (${authUser.id})`, 'color: #8b5cf6;');
      // 1. Try to fetch profile
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .single();

      if (data) {
        logger.log('%c[AuthContext] User profile loaded:', 'color: #059669;', data);
        setProfile(data as ProfileRow);
      } else {
        // 2. If profile does not exist yet, create it
        const newProfile = {
          id: authUser.id,
          email: authUser.email || '',
          name: String(authUser.user_metadata?.full_name || authUser.user_metadata?.name || authUser.email?.split('@')[0] || 'Adventurer'),
          avatar_url: (authUser.user_metadata?.avatar_url || authUser.user_metadata?.picture || null) as string | null,
        };

        logger.log('%c[AuthContext] Creating new profile in public.profiles:', 'color: #d97706;', newProfile);
        const { data: created, error: insertError } = await supabase
          .from('profiles')
          .upsert(newProfile, { onConflict: 'id' })
          .select()
          .single();

        if (created) {
          logger.log('%c[AuthContext] Profile created successfully:', 'color: #059669;', created);
          setProfile(created as ProfileRow);
        } else if (insertError) {
          logger.warn('[AuthContext] Could not upsert profile:', insertError);
        }
      }
    } catch (err) {
      logger.warn('[AuthContext] Failed to fetch/create profile:', err);
    } finally {
      inFlightProfileUserId.current = null;
    }
  };

  useEffect(() => {
    if (!isConfigured) {
      logger.log('%c[AuthContext] Supabase not configured -> Local guest mode active', 'color: #d97706;');
      storageService.initializeForUser(null);
      setIsLoading(false);
      return;
    }

    let activeInitPromise: Promise<void> | null = null;
    let initializedUserId: string | null | undefined = undefined;

    const handleSessionTransition = async (currentSession: Session | null, eventSource: string) => {
      const currentUserId = currentSession?.user?.id ?? null;

      // Keep session tokens fresh on TOKEN_REFRESHED without re-running full login hydration
      if (eventSource === 'TOKEN_REFRESHED') {
        setSession(currentSession);
        setUser(currentSession?.user ?? null);
        if (initializedUserId === currentUserId) {
          return;
        }
      }

      // Skip redundant initialization if already initialized for this exact user
      if (
        initializedUserId !== undefined &&
        initializedUserId === currentUserId &&
        (eventSource === 'INITIAL_SESSION' || eventSource === 'GET_SESSION' || eventSource === 'SIGNED_IN')
      ) {
        return;
      }

      if (activeInitPromise) {
        await activeInitPromise;
        if (initializedUserId === currentUserId) return;
      }

      activeInitPromise = (async () => {
        try {
          logger.log(`%c[AuthContext] Processing session transition [${eventSource}]: ${currentSession ? currentSession.user.email : 'Guest'}`, 'color: #0284c7; font-weight: bold;');
          initializedUserId = currentUserId;
          setSession(currentSession);
          setUser(currentSession?.user ?? null);
          await storageService.initializeForUser(currentSession?.user ?? null);
          if (currentSession?.user) {
            const isDmContext = isHostSession(getState()) && Boolean(storageService.getActiveCampaignId());
            await Promise.all([
              fetchProfile(currentSession.user),
              isDmContext ? Promise.resolve() : characterService.autoLoadRecentCharacter(),
            ]);
          } else {
            characterService.invalidateCache();
            setProfile(null);
          }
        } catch (err) {
          logger.warn('[AuthContext] Error handling session transition:', err);
        } finally {
          setIsLoading(false);
          activeInitPromise = null;
        }
      })();

      await activeInitPromise;
    };

    // 1. Check initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      handleSessionTransition(session, 'GET_SESSION');
    });

    // 2. Listen to real-time auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, newSession) => {
      handleSessionTransition(newSession, event);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [isConfigured]);

  const signInWithGoogle = async () => {
    if (!isConfigured) {
      return { error: new Error('Supabase is not configured.') };
    }

    // Redirect back to current window location after Google OAuth completes
    const redirectTo = window.location.origin + window.location.pathname;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
      },
    });

    return { error };
  };

  const signOut = async () => {
    if (!isConfigured) {
      await storageService.initializeForUser(null);
      characterService.invalidateCache();
      return { error: null };
    }

    await storageService.initializeForUser(null);
    characterService.invalidateCache();
    const { error } = await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setProfile(null);
    return { error };
  };

  const refreshProfile = async () => {
    if (user) {
      await fetchProfile(user);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        session,
        isLoading,
        isAuthenticated: !!user,
        isConfigured,
        signInWithGoogle,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
