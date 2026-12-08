import { Appearance } from 'react-native';
import { create } from 'zustand';
import { DarkColors, LightColors, ThemeColors } from '@/constants/theme';
import { StorageService } from '@/services/storage';

export type ThemePreference = 'light' | 'dark' | 'system';

interface ThemeState {
  themePreference: ThemePreference;
  systemColorScheme: 'light' | 'dark';
  isDark: boolean;
  colors: ThemeColors;
  isInitialized: boolean;

  initializeTheme: () => Promise<void>;
  setThemePreference: (pref: ThemePreference) => Promise<void>;
  updateSystemColorScheme: (scheme: 'light' | 'dark') => void;
}

const computeIsDark = (pref: ThemePreference, system: 'light' | 'dark'): boolean => {
  if (pref === 'light') return false;
  if (pref === 'dark') return true;
  return system === 'dark';
};

const getInitialSystemScheme = (): 'light' | 'dark' => {
  const current = Appearance.getColorScheme();
  return current === 'light' ? 'light' : 'dark';
};

const initialSystem = getInitialSystemScheme();
const defaultPref: ThemePreference = 'dark';
const initialIsDark = computeIsDark(defaultPref, initialSystem);
let appearanceListenerSubscription: { remove: () => void } | null = null;

export const useThemeStore = create<ThemeState>((set, get) => ({
  themePreference: defaultPref,
  systemColorScheme: initialSystem,
  isDark: initialIsDark,
  colors: initialIsDark ? DarkColors : LightColors,
  isInitialized: false,

  initializeTheme: async () => {
    try {
      const currentSystem = getInitialSystemScheme();
      const savedPref = await StorageService.get<ThemePreference>(
        StorageService.KEYS.THEME_PREFERENCE,
        'dark'
      );

      const isDark = computeIsDark(savedPref, currentSystem);

      set({
        themePreference: savedPref,
        systemColorScheme: currentSystem,
        isDark,
        colors: isDark ? DarkColors : LightColors,
        isInitialized: true,
      });

      // Register system appearance listener once to prevent duplicate listener leaks
      if (!appearanceListenerSubscription) {
        appearanceListenerSubscription = Appearance.addChangeListener(({ colorScheme }) => {
          const newSystem = colorScheme === 'light' ? 'light' : 'dark';
          get().updateSystemColorScheme(newSystem);
        });
      }
    } catch (e) {
      console.warn('[ThemeStore] Failed to load theme preference:', e);
      set({ isInitialized: true });
    }
  },

  setThemePreference: async (pref: ThemePreference) => {
    const isDark = computeIsDark(pref, get().systemColorScheme);
    set({
      themePreference: pref,
      isDark,
      colors: isDark ? DarkColors : LightColors,
    });
    await StorageService.set(StorageService.KEYS.THEME_PREFERENCE, pref);
  },

  updateSystemColorScheme: (scheme: 'light' | 'dark') => {
    const pref = get().themePreference;
    const isDark = computeIsDark(pref, scheme);
    set({
      systemColorScheme: scheme,
      isDark,
      colors: isDark ? DarkColors : LightColors,
    });
  },
}));

/**
 * Convenient hook providing active theme tokens and switching functions
 */
export const useTheme = () => {
  const colors = useThemeStore((s) => s.colors);
  const isDark = useThemeStore((s) => s.isDark);
  const themePreference = useThemeStore((s) => s.themePreference);
  const setThemePreference = useThemeStore((s) => s.setThemePreference);

  return {
    theme: colors,
    colors,
    isDark,
    themePreference,
    setThemePreference,
  };
};

