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

  // Computed
  isAuthenticated: boolean;
  needsProfile: boolean;
  needsRole: boolean;

  // Actions
  initialize: () => Promise<void>;
  signUp: (email: string, password: string) => Promise<{ error: string | null }>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  loadProfile: () => Promise<void>;
  createProfile: (input: profileService.CreateProfileInput) => Promise<{ error: string | null }>;
  updateProfile: (input: profileService.UpdateProfileInput) => Promise<{ error: string | null }>;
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

  // Computed getters
  get isAuthenticated() {
    return !!get().session;
  },

  get needsProfile() {
    return !!get().session && !get().profile;
  },

  get needsRole() {
    return !!get().profile && !get().profile.role;
  },

  // ─── Initialize ──────────────────────────────────────────────────

  initialize: async () => {
    try {
      set({ isLoading: true, error: null });

      // Get existing session
      const { data: session } = await authService.getSession();

      if (session) {
        set({ session, user: session.user });

        // Load profile
        const { data: profile } = await profileService.getProfile(session.user.id);
        set({ profile });
      }

      // Set up auth state listener
      supabase.auth.onAuthStateChange(async (event, newSession) => {
        set({ session: newSession, user: newSession?.user ?? null });

        if (event === 'SIGNED_IN' && newSession) {
          const { data: profile } = await profileService.getProfile(newSession.user.id);
          set({ profile });
        }

        if (event === 'SIGNED_OUT') {
          set({ profile: null, user: null, session: null });
        }
      });
    } catch (e) {
      set({ error: 'Failed to initialize app.' });
    } finally {
      set({ isLoading: false, isInitialized: true });
    }
  },

  // ─── Sign Up ─────────────────────────────────────────────────────

  signUp: async (email, password) => {
    set({ isLoading: true, error: null });

    const result = await authService.signUp(email, password);

    if (result.error) {
      set({ isLoading: false, error: result.error });
      return { error: result.error };
    }

    if (result.data) {
      set({
        user: result.data.user,
        session: result.data.session,
        isLoading: false,
      });
    }

    return { error: null };
  },

  // ─── Sign In ─────────────────────────────────────────────────────

  signIn: async (email, password) => {
    set({ isLoading: true, error: null });

    const result = await authService.signIn(email, password);

    if (result.error) {
      set({ isLoading: false, error: result.error });
      return { error: result.error };
    }

    if (result.data?.user) {
      set({ user: result.data.user, session: result.data.session });

      // Load profile after sign in
      const { data: profile } = await profileService.getProfile(result.data.user.id);
      set({ profile, isLoading: false });
    }

    return { error: null };
  },

  // ─── Sign Out ────────────────────────────────────────────────────

  signOut: async () => {
    set({ isLoading: true, error: null });
    await authService.signOut();
    set({
      user: null,
      session: null,
      profile: null,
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

  clearError: () => set({ error: null }),
}));
