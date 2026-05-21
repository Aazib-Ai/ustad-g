/**
 * apps/mobile/src/store/authStore.ts
 *
 * Global auth state management using Zustand.
 *
 * Manages:
 *   - Current user and session
 *   - User profile (from profiles table)
 *   - Loading and error states
 *   - Auth state listener (auto-refresh on session changes)
 *
 * AGENTS.md Section 17: Every screen must handle Loading, Error,
 * Empty, Success, and Retry states.
 */

import { Session, User } from '@supabase/supabase-js';
import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import * as authService from '../services/auth';
import * as profileService from '../services/profile';
import type { Profile } from '../../../../packages/shared/types';

// ─── Types ───────────────────────────────────────────────────────────

export interface AuthState {
  // State
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  isLoading: boolean;
  isInitialized: boolean;
  error: string | null;
  isProviderSetupComplete: boolean;

  // Computed
  isAuthenticated: boolean;
  needsProfile: boolean;
  needsRole: boolean;

  // Actions
  initialize: () => Promise<void>;
  signUp: (email: string, password: string, fullName?: string, role?: string, phone?: string) => Promise<{ error: string | null }>;
  verifyOtp: (email: string, token: string, type: 'signup' | 'recovery') => Promise<{ error: string | null }>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  loadProfile: () => Promise<void>;
  createProfile: (input: profileService.CreateProfileInput) => Promise<{ error: string | null }>;
  updateProfile: (input: profileService.UpdateProfileInput) => Promise<{ error: string | null }>;
  checkProviderSetup: () => Promise<void>;
  clearError: () => void;
}

// ─── Store ───────────────────────────────────────────────────────────

export const useAuthStore = create<AuthState>((set, get) => ({
  // Initial state
  user: null,
  session: null,
  profile: null,
  isLoading: true,
  isInitialized: false,
  error: null,
  isProviderSetupComplete: false,

  // Computed getters
  get isAuthenticated() {
    return !!get().session;
  },

  get needsProfile() {
    return !!get().session && !get().profile;
  },

  get needsRole() {
    return !!get().profile && !get().profile?.role;
  },

  // ─── Initialize ──────────────────────────────────────────────────

  initialize: async () => {
    try {
      set({ isLoading: true, error: null });

      // Get existing session — may return an AuthApiError if the stored
      // refresh token is expired or was revoked (e.g. after reinstall).
      let session: import('@supabase/supabase-js').Session | null = null;
      try {
        const result = await authService.getSession();
        if (result.error) {
          if (result.isTokenError) {
            // Stale / revoked refresh token — purge from AsyncStorage so the
            // user is routed cleanly to the login screen.
            console.log('[AUTH] Stale refresh token detected — clearing stored session.');
            await supabase.auth.signOut();
          } else {
            // Other error (e.g. network) — log but don't wipe session data
            console.warn('[AUTH] getSession error:', result.error);
          }
          // session remains null — user will be routed to login
        } else {
          session = result.data;
        }
      } catch (sessionErr: any) {
        // Catch any unexpected thrown errors (e.g. network issues at low level)
        console.warn('[AUTH] Unexpected error during getSession:', sessionErr);
      }

      if (session) {
        set({ session, user: session.user });

        // Load profile
        const { data: profile } = await profileService.getProfile(session.user.id);
        set({ profile });

        // Check if provider setup is complete
        if (profile?.role === 'provider') {
          const { data: prov } = await supabase
            .from('providers')
            .select('id')
            .eq('user_id', session.user.id)
            .maybeSingle();
          set({ isProviderSetupComplete: !!prov });
        } else {
          set({ isProviderSetupComplete: false });
        }
      }

      // Set up auth state listener
      supabase.auth.onAuthStateChange(async (event, newSession) => {
        console.log('[AUTH LISTENER] Event:', event, '| Session:', newSession ? 'YES' : 'NULL');
        set({ session: newSession, user: newSession?.user ?? null });

        if (event === 'SIGNED_IN' && newSession) {
          console.log('[AUTH LISTENER] SIGNED_IN — loading profile for:', newSession.user.id);
          let { data: profile } = await profileService.getProfile(newSession.user.id);
          console.log('[AUTH LISTENER] Profile loaded:', profile ? 'YES' : 'NULL');

          // Check if this is the admin email to ensure we update role before navigation
          const ADMIN_EMAIL = 'admin@ustadg.com';
          const isAdmin = newSession.user.email?.trim().toLowerCase() === ADMIN_EMAIL;

          if (isAdmin) {
            console.log('[AUTH LISTENER] Admin session detected, overriding role to admin');
            if (profile && profile.role !== 'admin') {
              await supabase
                .from('profiles')
                .update({ role: 'admin', full_name: profile.full_name || 'Admin' })
                .eq('id', newSession.user.id);
              profile.role = 'admin';
            } else if (!profile) {
              const { data: newProfile } = await supabase
                .from('profiles')
                .upsert({
                  id: newSession.user.id,
                  full_name: 'Admin',
                  role: 'admin',
                  created_at: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                })
                .select()
                .single();
              if (newProfile) {
                profile = newProfile as any;
              } else {
                profile = {
                  id: newSession.user.id,
                  full_name: 'Admin',
                  role: 'admin',
                  created_at: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                } as any;
              }
            }
          }

          // Check provider setup complete in auth state listener
          if (profile?.role === 'provider') {
            const { data: prov } = await supabase
              .from('providers')
              .select('id')
              .eq('user_id', newSession.user.id)
              .maybeSingle();
            set({ isProviderSetupComplete: !!prov });
          } else {
            set({ isProviderSetupComplete: false });
          }

          set({ profile });
        }

        if (event === 'SIGNED_OUT') {
          console.log('[AUTH LISTENER] SIGNED_OUT — clearing all state');
          set({ profile: null, user: null, session: null, isProviderSetupComplete: false });
        }
      });
    } catch (e) {
      set({ error: 'Failed to initialize app.' });
    } finally {
      set({ isLoading: false, isInitialized: true });
    }
  },

  // ─── Sign Up ─────────────────────────────────────────────────────

  signUp: async (email, password, fullName, role, phone) => {
    console.log('[STORE] signUp action called');
    set({ isLoading: true, error: null });

    const result = await authService.signUp(email, password, fullName, role, phone);

    console.log('[STORE] signUp result — error:', result.error ?? 'none');
    console.log('[STORE] signUp result — data:', result.data ? 'present' : 'null');

    if (result.error) {
      console.log('[STORE] signUp FAILED:', result.error);
      set({ isLoading: false, error: result.error });
      return { error: result.error };
    }

    if (result.data) {
      console.log('[STORE] signUp user id:', result.data.user?.id ?? 'null');
      console.log('[STORE] signUp session:', result.data.session ? 'YES' : 'NULL');

      set({
        user: result.data.user,
        session: result.data.session,
        isLoading: false,
      });

      // If we have a session immediately (email confirmation disabled),
      // try to load the profile that the DB trigger should have created.
      if (result.data.session && result.data.user) {
        console.log('[STORE] Loading profile for user:', result.data.user.id);
        const { data: profile } = await profileService.getProfile(result.data.user.id);
        console.log('[STORE] Profile loaded:', profile ? 'YES' : 'NULL');
        if (profile) {
          set({ profile });
          if (profile.role === 'provider') {
            const { data: prov } = await supabase
              .from('providers')
              .select('id')
              .eq('user_id', result.data.user.id)
              .maybeSingle();
            set({ isProviderSetupComplete: !!prov });
          } else {
            set({ isProviderSetupComplete: false });
          }
        }
      }
    }

    console.log('[STORE] signUp returning success (error: null)');
    return { error: null };
  },

  // ─── Verify OTP ──────────────────────────────────────────────────

  verifyOtp: async (email, token, type) => {
    set({ isLoading: true, error: null });
    const result = await authService.verifyOtp(email, token, type);
    
    if (result.error) {
      set({ isLoading: false, error: result.error });
      return { error: result.error };
    }

    if (result.data?.user) {
      set({ user: result.data.user, session: result.data.session });
      // If it's a signup OTP and we have a session, load the profile
      if (type === 'signup') {
        const { data: profile } = await profileService.getProfile(result.data.user.id);
        if (profile) {
          set({ profile });
          if (profile.role === 'provider') {
            const { data: prov } = await supabase
              .from('providers')
              .select('id')
              .eq('user_id', result.data.user.id)
              .maybeSingle();
            set({ isProviderSetupComplete: !!prov });
          } else {
            set({ isProviderSetupComplete: false });
          }
        }
      }
    }

    set({ isLoading: false });
    return { error: null };
  },

  // ─── Sign In ─────────────────────────────────────────────────────

  signIn: async (email, password) => {
    set({ isLoading: true, error: null });

    // ─── Admin Email Detection ───
    const ADMIN_EMAIL = 'admin@ustadg.com';
    const isAdminAttempt = email.trim().toLowerCase() === ADMIN_EMAIL;

    const result = await authService.signIn(email, password);


    if (result.error) {
      set({ isLoading: false, error: result.error });
      return { error: result.error };
    }

    if (result.data?.user) {
      set({ user: result.data.user, session: result.data.session });

      // Load profile after sign in
      const { data: profile } = await profileService.getProfile(result.data.user.id);

      // Check if user is blocked by admin
      if (profile && profile.is_blocked) {
        await supabase.auth.signOut();
        set({ user: null, session: null, profile: null, isLoading: false, error: 'Your account has been blocked by the administrator. Please contact support.' });
        return { error: 'Your account has been blocked by the administrator.' };
      }

      // Auto-set admin role for admin email
      if (isAdminAttempt) {
        console.log('[AUTH] Admin email detected, profile:', profile ? `exists (role=${profile.role})` : 'NULL');
        
        if (profile && profile.role !== 'admin') {
          // Profile exists but role is not admin — update it
          const updateResult = await supabase
            .from('profiles')
            .update({ role: 'admin', full_name: profile.full_name || 'Admin' })
            .eq('id', result.data.user.id);
          console.log('[AUTH] Updated profile role to admin:', updateResult.error?.message ?? 'success');
          const updatedProfile = { ...profile, role: 'admin' as const };
          set({ profile: updatedProfile, isProviderSetupComplete: false, isLoading: false });
        } else if (!profile) {
          // No profile exists yet — create one with admin role
          console.log('[AUTH] No profile found for admin, creating one...');
          const { data: newProfile, error: createErr } = await supabase
            .from('profiles')
            .upsert({
              id: result.data.user.id,
              full_name: 'Admin',
              role: 'admin',
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            })
            .select()
            .single();
          console.log('[AUTH] Admin profile create result:', createErr?.message ?? 'success');
          
          if (newProfile) {
            set({ profile: newProfile as any, isProviderSetupComplete: false, isLoading: false });
          } else {
            // Fallback: set a minimal profile in state so routing works
            set({ 
              profile: { 
                id: result.data.user.id, 
                full_name: 'Admin', 
                role: 'admin', 
                created_at: new Date().toISOString(), 
                updated_at: new Date().toISOString() 
              } as any, 
              isProviderSetupComplete: false,
              isLoading: false 
            });
          }
        } else {
          // Profile exists and role is already admin
          set({ profile, isProviderSetupComplete: false, isLoading: false });
        }
      } else {
        if (profile?.role === 'provider') {
          const { data: prov } = await supabase
            .from('providers')
            .select('id')
            .eq('user_id', result.data.user.id)
            .maybeSingle();
          set({ isProviderSetupComplete: !!prov, profile, isLoading: false });
        } else {
          set({ isProviderSetupComplete: false, profile, isLoading: false });
        }
      }
    }

    return { error: null };
  },

  // ─── Sign Out ────────────────────────────────────────────────────

  signOut: async () => {
    set({ isLoading: true, error: null });
    // Cleanup notification subscriptions before signing out
    try {
      const { useNotificationStore } = require('./notificationStore');
      useNotificationStore.getState().cleanup();
    } catch (e) { /* ignore if store not available */ }
    await authService.signOut();
    set({
      user: null,
      session: null,
      profile: null,
      isProviderSetupComplete: false,
      isLoading: false,
    });
  },

  // ─── Profile ─────────────────────────────────────────────────────

  loadProfile: async () => {
    const user = get().user;
    if (!user) return;

    const { data } = await profileService.getProfile(user.id);
    set({ profile: data });
  },

  createProfile: async (input) => {
    set({ isLoading: true, error: null });

    const result = await profileService.createProfile(input);

    if (result.error) {
      set({ isLoading: false, error: result.error });
      return { error: result.error };
    }

    set({ profile: result.data, isLoading: false });
    return { error: null };
  },

  updateProfile: async (input) => {
    const user = get().user;
    if (!user) return { error: 'Not authenticated.' };

    set({ isLoading: true, error: null });

    const result = await profileService.updateProfile(user.id, input);

    if (result.error) {
      set({ isLoading: false, error: result.error });
      return { error: result.error };
    }

    set({ profile: result.data, isLoading: false });
    return { error: null };
  },

  // ─── Utility ─────────────────────────────────────────────────────

  checkProviderSetup: async () => {
    const user = get().user;
    const profile = get().profile;

    if (!user || profile?.role !== 'provider') {
      set({ isProviderSetupComplete: false });
      return;
    }

    try {
      const { data, error } = await supabase
        .from('providers')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) {
        console.warn('[AUTH STORE] Error checking provider setup:', error.message);
        set({ isProviderSetupComplete: false });
      } else {
        set({ isProviderSetupComplete: !!data });
      }
    } catch (e) {
      console.warn('[AUTH STORE] Exception checking provider setup:', e);
      set({ isProviderSetupComplete: false });
    }
  },

  clearError: () => set({ error: null }),
}));
