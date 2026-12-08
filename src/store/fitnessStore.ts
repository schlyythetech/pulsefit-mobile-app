import { FitnessRepository } from '@/services/fitnessRepository';
import { getErrorMessage } from '@/services/mappers';
import { ACHIEVEMENTS, INITIAL_USER_PROFILE, WEIGHT_HISTORY } from '@/services/mockData';
import { StorageService } from '@/services/storage';
import { isSupabaseConfigured } from '@/services/supabase';
import { Achievement, DailyActivity, WeightEntry, WorkoutSession } from '@/types';
import { create } from 'zustand';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export const computeWeeklyActivityFromSessions = (
  sessions: WorkoutSession[],
  referenceDate = new Date()
): DailyActivity[] => {
  const base = new Date(referenceDate);
  base.setHours(0, 0, 0, 0);

  // Pre-build 7-day lookup map in O(7)
  const buckets = new Map<string, DailyActivity>();
  const orderedDates: string[] = [];

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(base);
    d.setDate(base.getDate() - offset);
    const isoDate = d.toISOString().slice(0, 10);
    orderedDates.push(isoDate);
    buckets.set(isoDate, {
      date: isoDate,
      dayOfWeek: DAY_LABELS[d.getDay()],
      durationMinutes: 0,
      caloriesBurned: 0,
      workoutsCompleted: 0,
    });
  }

  // Single O(N) pass over sessions instead of 7 separate filter scans
  for (let i = 0; i < sessions.length; i++) {
    const s = sessions[i];
    const dateKey = s.completedAt.slice(0, 10);
    const bucket = buckets.get(dateKey);
    if (bucket) {
      bucket.durationMinutes += Math.max(1, Math.round(s.durationSeconds / 60));
      bucket.caloriesBurned += s.caloriesBurned;
      bucket.workoutsCompleted += 1;
    }
  }

  return orderedDates.map((dateKey) => buckets.get(dateKey)!);
};

interface FitnessStoreState {
  weeklyActivity: DailyActivity[];
  weightHistory: WeightEntry[];
  achievements: Achievement[];
  isLoading: boolean;
  isMutating: boolean;
  error: string | null;

  loadFitnessData: (
    userId?: string,
    sessions?: WorkoutSession[],
    isGuest?: boolean
  ) => Promise<void>;
  syncWeeklyActivity: (sessions: WorkoutSession[]) => void;
  logWeight: (
    weightKg: number,
    note?: string,
    userId?: string,
    isGuest?: boolean
  ) => Promise<boolean>;
  deleteWeightLog: (
    entryId: string,
    userId?: string,
    isGuest?: boolean
  ) => Promise<boolean>;
  recordCompletedWorkout: (durationMinutes: number, caloriesBurned: number) => Promise<void>;
  unlockAchievement: (
    achievementId: string,
    userId?: string,
    isGuest?: boolean
  ) => Promise<void>;
  resetUserData: () => void;
  clearError: () => void;
}

export const useFitnessStore = create<FitnessStoreState>((set, get) => ({
  weeklyActivity: computeWeeklyActivityFromSessions([]),
  weightHistory: [],
  achievements: ACHIEVEMENTS.map((a) => ({ ...a, isUnlocked: false, currentValue: 0 })),
  isLoading: false,
  isMutating: false,
  error: null,

  clearError: () => set({ error: null }),

  resetUserData: () =>
    set({
      weeklyActivity: computeWeeklyActivityFromSessions([]),
      weightHistory: [],
      achievements: ACHIEVEMENTS.map((a) => ({ ...a, isUnlocked: false, currentValue: 0 })),
      error: null,
    }),

  syncWeeklyActivity: (sessions: WorkoutSession[]) => {
    set({ weeklyActivity: computeWeeklyActivityFromSessions(sessions) });
  },

  loadFitnessData: async (
    userId?: string,
    sessions: WorkoutSession[] = [],
    isGuest = false
  ) => {
    set({ isLoading: true, error: null });
    const computedWeekly = computeWeeklyActivityFromSessions(sessions);

    try {
      if (isSupabaseConfigured() && userId && !isGuest) {
        const [remoteWeights, remoteUnlocked] = await Promise.all([
          FitnessRepository.fetchWeightLogs(userId),
          FitnessRepository.fetchUnlockedAchievements(userId),
        ]);

        const unlockedMap = new Map(
          remoteUnlocked.map((row) => [row.achievement_id, row.unlocked_at])
        );

        const mergedAchievements = ACHIEVEMENTS.map((ach) => {
          const unlockedAt = unlockedMap.get(ach.id);
          return {
            ...ach,
            isUnlocked: Boolean(unlockedAt),
            unlockedAt: unlockedAt ? unlockedAt.split('T')[0] : undefined,
            currentValue: unlockedAt ? ach.targetValue : Math.min(sessions.length, ach.targetValue),
          };
        });

        await Promise.all([
          StorageService.set(StorageService.KEYS.WEIGHT_HISTORY, remoteWeights),
          StorageService.set(StorageService.KEYS.ACHIEVEMENTS, mergedAchievements),
        ]);

        set({
          weightHistory: remoteWeights,
          achievements: mergedAchievements,
          weeklyActivity: computedWeekly,
          isLoading: false,
        });
        return;
      }

      const useDemoFallback = isGuest || userId === INITIAL_USER_PROFILE.id;
      const storedWeight = await StorageService.get<WeightEntry[]>(
        StorageService.KEYS.WEIGHT_HISTORY,
        useDemoFallback ? WEIGHT_HISTORY : []
      );
      const storedAchievements = await StorageService.get<Achievement[]>(
        StorageService.KEYS.ACHIEVEMENTS,
        useDemoFallback
          ? ACHIEVEMENTS
          : ACHIEVEMENTS.map((a) => ({ ...a, isUnlocked: false, currentValue: 0 }))
      );

      set({
        weightHistory: storedWeight,
        achievements: storedAchievements,
        weeklyActivity: computedWeekly,
        isLoading: false,
      });
    } catch (err: unknown) {
      const cachedWeight = await StorageService.get<WeightEntry[]>(
        StorageService.KEYS.WEIGHT_HISTORY,
        []
      );
      set({
        weightHistory: cachedWeight,
        weeklyActivity: computedWeekly,
        isLoading: false,
        error: getErrorMessage(err, 'Failed to load progress data'),
      });
    }
  },

  logWeight: async (
    weightKg: number,
    note?: string,
    userId?: string,
    isGuest = false
  ): Promise<boolean> => {
    set({ isMutating: true, error: null });
    const today = new Date().toISOString().split('T')[0];

    try {
      let savedEntry: WeightEntry;

      if (isSupabaseConfigured() && userId && !isGuest) {
        savedEntry = await FitnessRepository.createWeightLog(
          { date: today, weightKg, note: note?.trim() || undefined },
          userId
        );
      } else {
        savedEntry = {
          id: `w_${Date.now()}`,
          date: today,
          weightKg,
          note: note?.trim() || undefined,
        };
      }

      const updated = [savedEntry, ...get().weightHistory];
      await StorageService.set(StorageService.KEYS.WEIGHT_HISTORY, updated);
      set({ weightHistory: updated, isMutating: false });
      return true;
    } catch (err: unknown) {
      set({
        isMutating: false,
        error: getErrorMessage(err, 'Failed to save weight entry'),
      });
      return false;
    }
  },

  deleteWeightLog: async (
    entryId: string,
    userId?: string,
    isGuest = false
  ): Promise<boolean> => {
    set({ isMutating: true, error: null });
    try {
      if (isSupabaseConfigured() && userId && !isGuest) {
        await FitnessRepository.deleteWeightLog(entryId, userId);
      }

      const updated = get().weightHistory.filter((entry) => entry.id !== entryId);
      await StorageService.set(StorageService.KEYS.WEIGHT_HISTORY, updated);
      set({ weightHistory: updated, isMutating: false });
      return true;
    } catch (err: unknown) {
      set({
        isMutating: false,
        error: getErrorMessage(err, 'Failed to delete weight entry'),
      });
      return false;
    }
  },

  recordCompletedWorkout: async (durationMinutes: number, caloriesBurned: number) => {
    const today = new Date().toISOString().split('T')[0];
    const currentActivity = [...get().weeklyActivity];

    const todayIndex = currentActivity.findIndex((item) => item.date === today);
    if (todayIndex >= 0) {
      currentActivity[todayIndex] = {
        ...currentActivity[todayIndex],
        caloriesBurned: currentActivity[todayIndex].caloriesBurned + caloriesBurned,
        durationMinutes: currentActivity[todayIndex].durationMinutes + durationMinutes,
        workoutsCompleted: currentActivity[todayIndex].workoutsCompleted + 1,
      };
    } else {
      currentActivity.push({
        date: today,
        dayOfWeek: DAY_LABELS[new Date().getDay()],
        caloriesBurned,
        durationMinutes,
        workoutsCompleted: 1,
      });
    }

    set({ weeklyActivity: currentActivity });
  },

  unlockAchievement: async (
    achievementId: string,
    userId?: string,
    isGuest = false
  ) => {
    try {
      if (isSupabaseConfigured() && userId && !isGuest) {
        await FitnessRepository.unlockAchievement(userId, achievementId);
      }

      const updated = get().achievements.map((ach) => {
        if (ach.id === achievementId) {
          return {
            ...ach,
            isUnlocked: true,
            unlockedAt: new Date().toISOString().split('T')[0],
            currentValue: ach.targetValue,
          };
        }
        return ach;
      });

      set({ achievements: updated });
      await StorageService.set(StorageService.KEYS.ACHIEVEMENTS, updated);
    } catch (err: unknown) {
      set({ error: getErrorMessage(err, 'Failed to save achievement') });
    }
  },
}));
