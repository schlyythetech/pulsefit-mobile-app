import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEYS = {
  USER_PROFILE: '@pulsefit_user_profile',
  WORKOUT_SESSIONS: '@pulsefit_workout_sessions',
  WEIGHT_HISTORY: '@pulsefit_weight_history',
  ACHIEVEMENTS: '@pulsefit_achievements',
  AUTH_TOKEN: '@pulsefit_auth_token',
  APP_SETTINGS: '@pulsefit_settings',
  THEME_PREFERENCE: '@pulsefit_theme_preference',
} as const;

export const StorageService = {
  async get<T>(key: string, defaultValue: T): Promise<T> {
    try {
      const data = await AsyncStorage.getItem(key);
      if (data !== null) {
        return JSON.parse(data) as T;
      }
      return defaultValue;
    } catch (error) {
      console.warn(`[StorageService] Failed to load key: ${key}`, error);
      return defaultValue;
    }
  },

  async set<T>(key: string, value: T): Promise<boolean> {
    try {
      await AsyncStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error(`[StorageService] Failed to save key: ${key}`, error);
      return false;
    }
  },

  async remove(key: string): Promise<boolean> {
    try {
      await AsyncStorage.removeItem(key);
      return true;
    } catch (error) {
      console.error(`[StorageService] Failed to remove key: ${key}`, error);
      return false;
    }
  },

  async clearAll(): Promise<void> {
    try {
      await AsyncStorage.clear();
    } catch (error) {
      console.error('[StorageService] Failed to clear storage', error);
    }
  },

  KEYS: STORAGE_KEYS,
};

