import React from 'react';
import { render, screen, waitFor } from '@testing-library/react-native';
import { router, useSegments } from 'expo-router';
import RootLayout from '@/app/_layout';
import { INITIAL_USER_PROFILE } from '@/services/mockData';
import { useAuthStore } from '@/store/authStore';
import { useFitnessStore } from '@/store/fitnessStore';
import { useThemeStore } from '@/store/themeStore';
import { useWorkoutStore } from '@/store/workoutStore';

const mockUseSegments = useSegments as jest.Mock;

describe('Navigation & Auth Guard (RootLayout)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useThemeStore.setState({ initializeTheme: jest.fn(async () => undefined) });
    useWorkoutStore.setState({
      loadStore: jest.fn(async () => undefined),
      resetUserData: jest.fn(),
    });
    useFitnessStore.setState({
      loadFitnessData: jest.fn(async () => undefined),
      resetUserData: jest.fn(),
    });
  });

  it('shows session restoration loading state while auth is initializing', async () => {
    mockUseSegments.mockReturnValue(['(tabs)']);
    useAuthStore.setState({
      initialize: jest.fn(async () => undefined),
      isLoading: true,
      isAuthenticated: false,
      user: null,
    });

    await render(<RootLayout />);
    expect(screen.getByText('Restoring your PulseFit session...')).toBeTruthy();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('redirects unauthenticated users away from protected (tabs) routes to /(auth)/login', async () => {
    mockUseSegments.mockReturnValue(['(tabs)']);
    useAuthStore.setState({
      initialize: jest.fn(async () => undefined),
      isLoading: false,
      isAuthenticated: false,
      user: null,
    });

    await render(<RootLayout />);

    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith('/(auth)/login');
    });
  });

  it('redirects authenticated users who have not completed onboarding to /onboarding', async () => {
    mockUseSegments.mockReturnValue(['(tabs)']);
    useAuthStore.setState({
      initialize: jest.fn(async () => undefined),
      isLoading: false,
      isAuthenticated: true,
      user: { ...INITIAL_USER_PROFILE, onboardingCompleted: false },
    });

    await render(<RootLayout />);

    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith('/onboarding');
    });
  });

  it('redirects fully onboarded authenticated users away from (auth) to /(tabs)', async () => {
    mockUseSegments.mockReturnValue(['(auth)']);
    useAuthStore.setState({
      initialize: jest.fn(async () => undefined),
      isLoading: false,
      isAuthenticated: true,
      user: { ...INITIAL_USER_PROFILE, onboardingCompleted: true },
    });

    await render(<RootLayout />);

    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith('/(tabs)');
    });
  });
});
