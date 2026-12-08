import { AvatarService } from '@/services/avatarService';
import {
  getErrorMessage,
  mapProfileRowToDomain,
  mapProfileUpdatesToRow,
} from '@/services/mappers';
import { INITIAL_USER_PROFILE } from '@/services/mockData';
import { StorageService } from '@/services/storage';
import { isSupabaseConfigured, supabase } from '@/services/supabase';
import { UserProfile } from '@/types';
import { ProfileRow } from '@/types/database';
import { create } from 'zustand';

interface AuthState {
  user: UserProfile | null;
  avatarDisplayUrl: string | null;
  isAuthenticated: boolean;
  isGuestMode: boolean;
  isLoading: boolean;
  isUploadingAvatar: boolean;
  error: string | null;
  infoMessage: string | null;

  initialize: () => Promise<void>;
  login: (email: string, password: string) => Promise<boolean>;
  loginAsGuest: () => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<boolean>;
  completeOnboarding: (onboardingData: Partial<UserProfile>) => Promise<boolean>;
  uploadAvatar: (localUri: string, mimeType?: string) => Promise<boolean>;
  clearError: () => void;
}

let authListenerRegistered = false;

const resolveAvatarUrl = async (avatarUrl?: string): Promise<string | null> => {
  if (!avatarUrl) return null;
  if (avatarUrl.startsWith('http://') || avatarUrl.startsWith('https://')) {
    return avatarUrl;
  }
  if (!isSupabaseConfigured()) return null;
  try {
    return await AvatarService.getSignedAvatarUrl(avatarUrl);
  } catch {
    return null;
  }
};

const PROFILE_COLUMNS =
  'id,email,name,avatar_url,fitness_goal,experience_level,height_cm,weight_kg,target_weight_kg,preferred_workout_days,preferred_unit,notifications_enabled,rest_timer_sound,onboarding_completed,created_at';

const fetchOrCreateProfile = async (
  userId: string,
  email: string,
  fallbackName?: string
): Promise<UserProfile> => {
  const { data, error } = await supabase
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch profile: ${error.message}`);
  }

  if (data) {
    return mapProfileRowToDomain(data as ProfileRow);
  }

  // Fallback if trigger hasn't created the row yet
  const insertPayload = {
    id: userId,
    email,
    name: fallbackName || 'Athlete',
    onboarding_completed: false,
  };

  const { data: created, error: insertError } = await supabase
    .from('profiles')
    .upsert(insertPayload, { onConflict: 'id' })
    .select(PROFILE_COLUMNS)
    .single();

  if (insertError || !created) {
    throw new Error(`Failed to initialize profile: ${insertError?.message ?? 'Unknown error'}`);
  }

  return mapProfileRowToDomain(created as ProfileRow);
};

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  avatarDisplayUrl: null,
  isAuthenticated: false,
  isGuestMode: false,
  isLoading: true,
  isUploadingAvatar: false,
  error: null,
  infoMessage: null,

  clearError: () => set({ error: null, infoMessage: null }),

  initialize: async () => {
    set({ isLoading: true, error: null });
    try {
      if (isSupabaseConfigured()) {
        if (!authListenerRegistered) {
          authListenerRegistered = true;
          supabase.auth.onAuthStateChange(async (event, session) => {
            if (event === 'SIGNED_OUT' || !session?.user) {
              set({
                user: null,
                avatarDisplayUrl: null,
                isAuthenticated: false,
                isGuestMode: false,
              });
            } else if (event === 'TOKEN_REFRESHED' || event === 'SIGNED_IN') {
              const current = get().user;
              if (!current || current.id !== session.user.id) {
                try {
                  const profile = await fetchOrCreateProfile(
                    session.user.id,
                    session.user.email ?? '',
                    (session.user.user_metadata?.full_name as string | undefined) ?? undefined
                  );
                  const displayUrl = await resolveAvatarUrl(profile.avatarUrl);
                  set({
                    user: profile,
                    avatarDisplayUrl: displayUrl,
                    isAuthenticated: true,
                    isGuestMode: false,
                  });
                } catch (syncErr) {
                  set({ error: getErrorMessage(syncErr, 'Could not refresh user profile') });
                }
              }
            }
          });
        }

        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) {
          throw sessionError;
        }

        if (sessionData.session?.user) {
          const authUser = sessionData.session.user;
          const profile = await fetchOrCreateProfile(
            authUser.id,
            authUser.email ?? '',
            (authUser.user_metadata?.full_name as string | undefined) ?? undefined
          );
          const displayUrl = await resolveAvatarUrl(profile.avatarUrl);
          await StorageService.set(StorageService.KEYS.USER_PROFILE, profile);
          set({
            user: profile,
            avatarDisplayUrl: displayUrl,
            isAuthenticated: true,
            isGuestMode: false,
            isLoading: false,
          });
          return;
        }

        // No active Supabase session: require explicit sign-in
        set({
          user: null,
          avatarDisplayUrl: null,
          isAuthenticated: false,
          isGuestMode: false,
          isLoading: false,
        });
        return;
      }

      // Offline/unconfigured mode: restore explicitly saved session only (never auto-login demo user)
      const storedUser = await StorageService.get<UserProfile | null>(
        StorageService.KEYS.USER_PROFILE,
        null
      );

      if (storedUser) {
        set({
          user: storedUser,
          avatarDisplayUrl: storedUser.avatarUrl ?? null,
          isAuthenticated: true,
          isGuestMode: storedUser.id === INITIAL_USER_PROFILE.id,
          isLoading: false,
        });
      } else {
        set({
          user: null,
          avatarDisplayUrl: null,
          isAuthenticated: false,
          isGuestMode: false,
          isLoading: false,
        });
      }
    } catch (err: unknown) {
      set({
        user: null,
        avatarDisplayUrl: null,
        isAuthenticated: false,
        isLoading: false,
        error: getErrorMessage(err, 'Failed to restore session'),
      });
    }
  },

  login: async (email: string, password: string) => {
    set({ isLoading: true, error: null, infoMessage: null });
    try {
      const cleanEmail = email.trim().toLowerCase();

      if (isSupabaseConfigured()) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (error) {
          throw error;
        }
        if (!data.user) {
          throw new Error('Authentication succeeded without a user record.');
        }

        const profile = await fetchOrCreateProfile(
          data.user.id,
          data.user.email ?? cleanEmail,
          (data.user.user_metadata?.full_name as string | undefined) ?? undefined
        );
        const displayUrl = await resolveAvatarUrl(profile.avatarUrl);

        await StorageService.set(StorageService.KEYS.USER_PROFILE, profile);
        set({
          user: profile,
          avatarDisplayUrl: displayUrl,
          isAuthenticated: true,
          isGuestMode: false,
          isLoading: false,
        });
        return true;
      }

      // Offline mode fallback when Supabase env vars are not set
      const localUser: UserProfile = {
        ...INITIAL_USER_PROFILE,
        id: `local_${cleanEmail}`,
        email: cleanEmail,
        name: cleanEmail.split('@')[0] || 'Athlete',
        onboardingCompleted: true,
      };
      await StorageService.set(StorageService.KEYS.USER_PROFILE, localUser);
      set({
        user: localUser,
        avatarDisplayUrl: localUser.avatarUrl ?? null,
        isAuthenticated: true,
        isGuestMode: false,
        isLoading: false,
      });
      return true;
    } catch (err: unknown) {
      set({
        error: getErrorMessage(err, 'Invalid email or password'),
        isLoading: false,
      });
      return false;
    }
  },

  loginAsGuest: async () => {
    set({ isLoading: true, error: null, infoMessage: null });
    await StorageService.set(StorageService.KEYS.USER_PROFILE, INITIAL_USER_PROFILE);
    set({
      user: INITIAL_USER_PROFILE,
      avatarDisplayUrl: INITIAL_USER_PROFILE.avatarUrl ?? null,
      isAuthenticated: true,
      isGuestMode: true,
      isLoading: false,
    });
  },

  register: async (name: string, email: string, password: string) => {
    set({ isLoading: true, error: null, infoMessage: null });
    try {
      const cleanName = name.trim();
      const cleanEmail = email.trim().toLowerCase();

      if (isSupabaseConfigured()) {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: { full_name: cleanName },
          },
        });

        if (error) {
          throw error;
        }
        if (!data.user) {
          throw new Error('Registration failed: no user returned by Supabase.');
        }

        // If email confirmation is enabled in Supabase, session will be null until confirmed
        if (!data.session) {
          set({
            isLoading: false,
            infoMessage:
              'Account created! Please check your email to confirm your account, then sign in.',
          });
          return false;
        }

        const profile = await fetchOrCreateProfile(data.user.id, cleanEmail, cleanName);
        await StorageService.set(StorageService.KEYS.USER_PROFILE, profile);
        set({
          user: profile,
          avatarDisplayUrl: null,
          isAuthenticated: true,
          isGuestMode: false,
          isLoading: false,
        });
        return true;
      }

      // Offline mode registration
      const newUser: UserProfile = {
        id: `usr_${Date.now()}`,
        name: cleanName,
        email: cleanEmail,
        fitnessGoal: 'muscle_gain',
        experienceLevel: 'beginner',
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

      await StorageService.set(StorageService.KEYS.USER_PROFILE, newUser);
      set({
        user: newUser,
        avatarDisplayUrl: null,
        isAuthenticated: true,
        isGuestMode: false,
        isLoading: false,
      });
      return true;
    } catch (err: unknown) {
      set({
        error: getErrorMessage(err, 'Registration failed'),
        isLoading: false,
      });
      return false;
    }
  },

  logout: async () => {
    set({ isLoading: true, error: null });
    try {
      if (isSupabaseConfigured() && !get().isGuestMode) {
        const { error } = await supabase.auth.signOut();
        if (error) {
          throw error;
        }
      }
      // Clear cached user-scoped local data to prevent cross-account leakage on shared devices
      await Promise.all([
        StorageService.remove(StorageService.KEYS.USER_PROFILE),
        StorageService.remove(StorageService.KEYS.WORKOUT_SESSIONS),
        StorageService.remove(StorageService.KEYS.WEIGHT_HISTORY),
        StorageService.remove(StorageService.KEYS.ACHIEVEMENTS),
      ]);
      set({
        user: null,
        avatarDisplayUrl: null,
        isAuthenticated: false,
        isGuestMode: false,
        isLoading: false,
        error: null,
      });
    } catch (err: unknown) {
      set({
        error: getErrorMessage(err, 'Logout failed'),
        isLoading: false,
      });
    }
  },

  updateProfile: async (updates: Partial<UserProfile>) => {
    const currentUser = get().user;
    if (!currentUser) return false;

    const previousUser = currentUser;
    const updated: UserProfile = { ...currentUser, ...updates };
    set({ user: updated, error: null });

    try {
      if (isSupabaseConfigured() && !get().isGuestMode) {
        const rowPayload = mapProfileUpdatesToRow(updates);
        const { data, error } = await supabase
          .from('profiles')
          .update(rowPayload)
          .eq('id', currentUser.id)
          .select(PROFILE_COLUMNS)
          .single();

        if (error || !data) {
          throw new Error(error?.message ?? 'Failed to update profile in Supabase');
        }

        const syncedUser = mapProfileRowToDomain(data as ProfileRow);
        set({ user: syncedUser });
        await StorageService.set(StorageService.KEYS.USER_PROFILE, syncedUser);
        return true;
      }

      await StorageService.set(StorageService.KEYS.USER_PROFILE, updated);
      return true;
    } catch (err: unknown) {
      // Revert optimistic update on remote failure
      set({
        user: previousUser,
        error: getErrorMessage(err, 'Failed to save profile changes'),
      });
      return false;
    }
  },

  completeOnboarding: async (onboardingData: Partial<UserProfile>) => {
    const currentUser = get().user;
    if (!currentUser) return false;

    return get().updateProfile({
      ...onboardingData,
      onboardingCompleted: true,
    });
  },

  uploadAvatar: async (localUri: string, mimeType = 'image/jpeg') => {
    const currentUser = get().user;
    if (!currentUser) return false;

    set({ isUploadingAvatar: true, error: null });
    try {
      if (isSupabaseConfigured() && !get().isGuestMode) {
        const { storagePath, signedUrl } = await AvatarService.uploadAvatar(
          currentUser.id,
          localUri,
          mimeType
        );
        const saved = await get().updateProfile({ avatarUrl: storagePath });
        if (!saved) {
          set({ isUploadingAvatar: false });
          return false;
        }
        set({ avatarDisplayUrl: signedUrl, isUploadingAvatar: false });
        return true;
      }

      // Local-only fallback when offline
      await get().updateProfile({ avatarUrl: localUri });
      set({ avatarDisplayUrl: localUri, isUploadingAvatar: false });
      return true;
    } catch (err: unknown) {
      set({
        error: getErrorMessage(err, 'Failed to upload avatar'),
        isUploadingAvatar: false,
      });
      return false;
    }
  },
}));
