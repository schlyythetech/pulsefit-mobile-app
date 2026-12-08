import { INITIAL_USER_PROFILE } from '@/services/mockData';
import { StorageService } from '@/services/storage';
import { isSupabaseConfigured, supabase } from '@/services/supabase';
import { UserProfile } from '@/types';
import { create } from 'zustand';

interface AuthState {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  initialize: () => Promise<void>;
  login: (email: string, password?: string) => Promise<boolean>;
  register: (name: string, email: string, password?: string) => Promise<boolean>;
  logout: () => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  completeOnboarding: (onboardingData: Partial<UserProfile>) => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,

  initialize: async () => {
    set({ isLoading: true, error: null });
    try {
      if (isSupabaseConfigured()) {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .single();

          if (profile) {
            set({ user: profile as UserProfile, isAuthenticated: true, isLoading: false });
            return;
          }
        }
      }

      // Check local storage persistence
      const storedUser = await StorageService.get<UserProfile | null>(
        StorageService.KEYS.USER_PROFILE,
        INITIAL_USER_PROFILE
      );

      set({
        user: storedUser,
        isAuthenticated: Boolean(storedUser?.onboardingCompleted),
        isLoading: false,
      });
    } catch (err) {
      console.error('[AuthStore] Init failed:', err);
      set({
        user: INITIAL_USER_PROFILE,
        isAuthenticated: true,
        isLoading: false,
      });
    }
  },

  login: async (email: string, password?: string) => {
    set({ isLoading: true, error: null });
    try {
      if (isSupabaseConfigured() && password) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        if (data.user) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', data.user.id)
            .single();

          if (profile) {
            set({ user: profile as UserProfile, isAuthenticated: true, isLoading: false });
            await StorageService.set(StorageService.KEYS.USER_PROFILE, profile);
            return true;
          }
        }
      }

      // Local mock login
      const current = get().user || INITIAL_USER_PROFILE;
      const updatedUser: UserProfile = {
        ...current,
        email,
      };

      await StorageService.set(StorageService.KEYS.USER_PROFILE, updatedUser);
      set({ user: updatedUser, isAuthenticated: true, isLoading: false });
      return true;
    } catch (err: any) {
      set({ error: err.message || 'Login failed', isLoading: false });
      return false;
    }
  },

  register: async (name: string, email: string, password?: string) => {
    set({ isLoading: true, error: null });
    try {
      if (isSupabaseConfigured() && password) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: name },
          },
        });
        if (error) throw error;
        if (data.user) {
          const newProfile: UserProfile = {
            id: data.user.id,
            email,
            name,
            fitnessGoal: 'muscle_gain',
            experienceLevel: 'intermediate',
            heightCm: 175,
            weightKg: 75,
            targetWeightKg: 75,
            preferredWorkoutDays: ['Mon', 'Wed', 'Fri'],
            preferredUnit: 'metric',
            notificationsEnabled: true,
            restTimerSound: true,
            onboardingCompleted: false,
            createdAt: new Date().toISOString(),
          };

          await supabase.from('profiles').upsert(newProfile);
          await StorageService.set(StorageService.KEYS.USER_PROFILE, newProfile);
          set({ user: newProfile, isAuthenticated: true, isLoading: false });
          return true;
        }
      }

      // Local mock register
      const newUser: UserProfile = {
        id: `usr_${Date.now()}`,
        name,
        email,
        fitnessGoal: 'muscle_gain',
        experienceLevel: 'beginner',
        heightCm: 175,
        weightKg: 75,
        preferredWorkoutDays: ['Mon', 'Wed', 'Fri'],
        preferredUnit: 'metric',
        notificationsEnabled: true,
        restTimerSound: true,
        onboardingCompleted: false,
        createdAt: new Date().toISOString(),
      };

      await StorageService.set(StorageService.KEYS.USER_PROFILE, newUser);
      set({ user: newUser, isAuthenticated: true, isLoading: false });
      return true;
    } catch (err: any) {
      set({ error: err.message || 'Registration failed', isLoading: false });
      return false;
    }
  },

  logout: async () => {
    try {
      if (isSupabaseConfigured()) {
        await supabase.auth.signOut();
      }
      await StorageService.remove(StorageService.KEYS.USER_PROFILE);
      set({ user: null, isAuthenticated: false, error: null });
    } catch (err) {
      console.error('[AuthStore] Logout error:', err);
    }
  },

  updateProfile: async (updates: Partial<UserProfile>) => {
    const currentUser = get().user;
    if (!currentUser) return;

    const updated = { ...currentUser, ...updates };
    set({ user: updated });
    await StorageService.set(StorageService.KEYS.USER_PROFILE, updated);

    if (isSupabaseConfigured()) {
      try {
        await supabase.from('profiles').update(updates).eq('id', currentUser.id);
      } catch (e) {
        console.warn('[AuthStore] Failed to update remote Supabase profile:', e);
      }
    }
  },

  completeOnboarding: async (onboardingData: Partial<UserProfile>) => {
    const currentUser = get().user || INITIAL_USER_PROFILE;
    const finalProfile: UserProfile = {
      ...currentUser,
      ...onboardingData,
      onboardingCompleted: true,
    };

    set({ user: finalProfile, isAuthenticated: true });
    await StorageService.set(StorageService.KEYS.USER_PROFILE, finalProfile);

    if (isSupabaseConfigured()) {
      try {
        await supabase.from('profiles').upsert(finalProfile);
      } catch (e) {
        console.warn('[AuthStore] Onboarding sync to Supabase skipped:', e);
      }
    }
  },
}));

