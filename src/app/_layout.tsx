import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RestTimerModal } from '@/components/ui/RestTimerModal';
import { useAuthStore } from '@/store/authStore';
import { useFitnessStore } from '@/store/fitnessStore';
import { useTheme, useThemeStore } from '@/store/themeStore';
import { useWorkoutStore } from '@/store/workoutStore';

export default function RootLayout() {
  const { initialize } = useAuthStore();
  const { loadStore } = useWorkoutStore();
  const { loadFitnessData } = useFitnessStore();
  const { initializeTheme } = useThemeStore();
  const { colors, isDark } = useTheme();

  useEffect(() => {
    initializeTheme();
    initialize();
    loadStore();
    loadFitnessData();
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding/index" options={{ headerShown: false }} />
        <Stack.Screen
          name="workout/[id]"
          options={{
            headerShown: false,
            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="workout/active"
          options={{
            headerShown: false,
            presentation: 'fullScreenModal',
          }}
        />
        <Stack.Screen
          name="exercise/[id]"
          options={{
            headerShown: false,
            presentation: 'modal',
          }}
        />
      </Stack>
      <RestTimerModal />
    </SafeAreaProvider>
  );
}
