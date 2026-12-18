import { create } from 'zustand';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { getPublicSiteUrl } from '@/config/site';

export interface UserProfile {
  id: string;
  username: string | null;
  display_name: string;
  avatar_url: string | null;
  bio: string | null;
  is_public: boolean;
  created_at?: string;
  updated_at?: string;
}

interface AuthState {
  configured: boolean;
  initialized: boolean;
  loading: boolean;
  session: Session | null;
  user: User | null;
  profile: UserProfile | null;
  error: string | null;
  initialize: () => () => void;
  clearError: () => void;
  signInWithEmail: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signUpWithEmail: (params: {
    displayName: string;
    email: string;
    password: string;
  }) => Promise<{ ok: boolean; needsEmailConfirm?: boolean; error?: string }>;
  signInWithOAuth: (provider: 'google' | 'github') => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<{ ok: boolean; error?: string }>;
  updatePassword: (newPassword: string) => Promise<{ ok: boolean; error?: string }>;
  refreshProfile: () => Promise<void>;
  updateProfile: (updates: {
    username?: string;
    display_name?: string;
    bio?: string;
    avatar_url?: string | null;
    is_public?: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;
}

async function fetchUserProfile(userId: string): Promise<UserProfile | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, display_name, avatar_url, bio, is_public, created_at, updated_at')
    .eq('id', userId)
    .maybeSingle();

  if (error || !data) return null;
  return data as UserProfile;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  configured: isSupabaseConfigured(),
  initialized: false,
  loading: false,
  session: null,
  user: null,
  profile: null,
  error: null,

  clearError: () => set({ error: null }),

  initialize: () => {
    if (!supabase) {
      set({ initialized: true, loading: false, configured: false });
      return () => {};
    }

    let active = true;
    set({ loading: true });

    supabase.auth
      .getSession()
      .then(async ({ data, error }) => {
        if (!active) return;
        if (error) {
          set({ initialized: true, loading: false, error: error.message });
          return;
        }
        const session = data.session ?? null;
        const user = session?.user ?? null;
        const profile = user ? await fetchUserProfile(user.id) : null;
        if (!active) return;
        set({
          initialized: true,
          loading: false,
          session,
          user,
          profile,
          error: null,
        });
      })
      .catch(() => {
        if (active) set({ initialized: true, loading: false });
      });

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!active) return;
      const user = session?.user ?? null;
      const profile = user ? await fetchUserProfile(user.id) : null;
      if (!active) return;
      set({ session, user, profile, initialized: true, loading: false });
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  },

  signInWithEmail: async (email, password) => {
    if (!supabase) {
      return { ok: false, error: 'Supabase is not configured in environment variables yet.' };
    }
    set({ loading: true, error: null });
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      set({ loading: false, error: error.message });
      return { ok: false, error: error.message };
    }
    const profile = data.user ? await fetchUserProfile(data.user.id) : null;
    set({ session: data.session, user: data.user, profile, loading: false, error: null });
    return { ok: true };
  },

  signUpWithEmail: async ({ displayName, email, password }) => {
    if (!supabase) {
      return { ok: false, error: 'Supabase is not configured in environment variables yet.' };
    }
    set({ loading: true, error: null });
    const redirectTo = `${getPublicSiteUrl()}/login`;
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectTo,
        data: {
          full_name: displayName.trim(),
          name: displayName.trim(),
        },
      },
    });
    if (error) {
      set({ loading: false, error: error.message });
      return { ok: false, error: error.message };
    }
    const profile = data.user ? await fetchUserProfile(data.user.id) : null;
    set({
      session: data.session,
      user: data.user,
      profile,
      loading: false,
      error: null,
    });
    return { ok: true, needsEmailConfirm: !data.session };
  },

  signInWithOAuth: async (provider) => {
    if (!supabase) {
      return { ok: false, error: 'Supabase is not configured in environment variables yet.' };
    }
    set({ loading: true, error: null });
    const redirectTo = `${getPublicSiteUrl()}/profile`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo },
    });
    if (error) {
      set({ loading: false, error: error.message });
      return { ok: false, error: error.message };
    }
    return { ok: true };
  },

  signOut: async () => {
    if (!supabase) return;
    set({ loading: true });
    await supabase.auth.signOut();
    set({ session: null, user: null, profile: null, loading: false, error: null });
  },

  requestPasswordReset: async (email) => {
    if (!supabase) {
      return { ok: false, error: 'Supabase is not configured in environment variables yet.' };
    }
    set({ loading: true, error: null });
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${getPublicSiteUrl()}/reset-password`,
    });
    set({ loading: false, error: error ? error.message : null });
    return error ? { ok: false, error: error.message } : { ok: true };
  },

  updatePassword: async (newPassword) => {
    if (!supabase) {
      return { ok: false, error: 'Supabase is not configured in environment variables yet.' };
    }
    set({ loading: true, error: null });
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    set({ loading: false, error: error ? error.message : null });
    return error ? { ok: false, error: error.message } : { ok: true };
  },

  refreshProfile: async () => {
    const user = get().user;
    if (!user) return;
    const profile = await fetchUserProfile(user.id);
    if (profile) set({ profile });
  },

  updateProfile: async (updates) => {
    const user = get().user;
    if (!supabase || !user) {
      return { ok: false, error: 'Please sign in to update your profile.' };
    }
    const { data, error } = await supabase
      .from('profiles')
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq('id', user.id)
      .select('id, username, display_name, avatar_url, bio, is_public, created_at, updated_at')
      .single();

    if (error) {
      return { ok: false, error: error.message };
    }
    set({ profile: data as UserProfile });
    return { ok: true };
  },
}));
