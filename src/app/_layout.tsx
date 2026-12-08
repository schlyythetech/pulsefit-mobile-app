import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router, Stack, useSegments } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RestTimerModal } from '@/components/ui/RestTimerModal';
import { Spacing, Typography } from '@/constants/theme';
import { useAuthStore } from '@/store/authStore';
import { useFitnessStore } from '@/store/fitnessStore';
import { useTheme, useThemeStore } from '@/store/themeStore';
import { useWorkoutStore } from '@/store/workoutStore';

export default function RootLayout() {
  const initialize = useAuthStore((s) => s.initialize);
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isGuestMode = useAuthStore((s) => s.isGuestMode);
  const isAuthLoading = useAuthStore((s) => s.isLoading);

  const loadStore = useWorkoutStore((s) => s.loadStore);
  const resetWorkoutData = useWorkoutStore((s) => s.resetUserData);
  const loadFitnessData = useFitnessStore((s) => s.loadFitnessData);
  const resetFitnessData = useFitnessStore((s) => s.resetUserData);
  const initializeTheme = useThemeStore((s) => s.initializeTheme);
  const { colors, isDark } = useTheme();
  const segments = useSegments();

  useEffect(() => {
    initializeTheme();
    initialize();
  }, [initializeTheme, initialize]);

  // Load user-scoped workout and progress data when authenticated; clear on sign-out
  useEffect(() => {
    if (isAuthLoading) return;

    if (isAuthenticated && user) {
      let cancelled = false;
      (async () => {
        await loadStore(user.id, isGuestMode);
        if (!cancelled) {
          const latestSessions = useWorkoutStore.getState().sessions;
          await loadFitnessData(user.id, latestSessions, isGuestMode);
        }
      })();
      return () => {
        cancelled = true;
      };
    }

    resetWorkoutData();
    resetFitnessData();
  }, [
    isAuthLoading,
    isAuthenticated,
    user?.id,
    isGuestMode,
    loadStore,
    loadFitnessData,
    resetWorkoutData,
    resetFitnessData,
  ]);

  // Route protection guard
  useEffect(() => {
    if (isAuthLoading) return;

    const firstSegment = segments[0];
    const inAuthGroup = firstSegment === '(auth)';
    const inOnboarding = firstSegment === 'onboarding';

    if (!isAuthenticated) {
      if (!inAuthGroup) {
        router.replace('/(auth)/login');
      }
      return;
    }

    if (user && !user.onboardingCompleted) {
      if (!inOnboarding) {
        router.replace('/onboarding');
      }
      return;
    }

    if (inAuthGroup || inOnboarding) {
      router.replace('/(tabs)');
    }
  }, [isAuthLoading, isAuthenticated, user?.onboardingCompleted, segments]);

  return (
    <SafeAreaProvider>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {isAuthLoading ? (
        <View style={[styles.loadingScreen, { backgroundColor: colors.background }]}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
            Restoring your PulseFit session...
          </Text>
        </View>
      ) : (
        <>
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
        </>
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  loadingText: {
    fontSize: Typography.sizes.subhead,
    fontWeight: Typography.weights.medium,
  },
});
