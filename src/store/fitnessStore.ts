import { ACHIEVEMENTS, WEIGHT_HISTORY, WEEKLY_ACTIVITY } from '@/services/mockData';
import { StorageService } from '@/services/storage';
import { Achievement, DailyActivity, WeightEntry } from '@/types';
import { create } from 'zustand';

interface FitnessStoreState {
  weeklyActivity: DailyActivity[];
  weightHistory: WeightEntry[];
  achievements: Achievement[];
  isLoading: boolean;

  loadFitnessData: () => Promise<void>;
  logWeight: (weightKg: number, note?: string) => Promise<void>;
  recordCompletedWorkout: (durationMinutes: number, caloriesBurned: number) => Promise<void>;
  unlockAchievement: (achievementId: string) => Promise<void>;
}

export const useFitnessStore = create<FitnessStoreState>((set, get) => ({
  weeklyActivity: WEEKLY_ACTIVITY,
  weightHistory: WEIGHT_HISTORY,
  achievements: ACHIEVEMENTS,
  isLoading: false,

  loadFitnessData: async () => {
    set({ isLoading: true });
    try {
      const storedWeight = await StorageService.get<WeightEntry[]>(
        StorageService.KEYS.WEIGHT_HISTORY,
        WEIGHT_HISTORY
      );
      const storedAchievements = await StorageService.get<Achievement[]>(
        StorageService.KEYS.ACHIEVEMENTS,
        ACHIEVEMENTS
      );

      set({
        weightHistory: storedWeight,
        achievements: storedAchievements,
        weeklyActivity: WEEKLY_ACTIVITY,
        isLoading: false,
      });
    } catch (e) {
      console.warn('[FitnessStore] Load failed:', e);
      set({ isLoading: false });
    }
  },

  logWeight: async (weightKg: number, note?: string) => {
    const today = new Date().toISOString().split('T')[0];
    const newEntry: WeightEntry = {
      id: `w_${Date.now()}`,
      date: today,
      weightKg,
      note,
    };

    const updated = [newEntry, ...get().weightHistory];
    set({ weightHistory: updated });
    await StorageService.set(StorageService.KEYS.WEIGHT_HISTORY, updated);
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
      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const dayOfWeek = days[new Date().getDay()];
      currentActivity.push({
        date: today,
        dayOfWeek,
        caloriesBurned,
        durationMinutes,
        workoutsCompleted: 1,
      });
    }

    set({ weeklyActivity: currentActivity });
  },

  unlockAchievement: async (achievementId: string) => {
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
  },
}));

