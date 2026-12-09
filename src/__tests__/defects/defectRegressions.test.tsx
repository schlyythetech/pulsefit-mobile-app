import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Tabs } from 'expo-router';
import { Appearance, StyleSheet } from 'react-native';
import * as SafeAreaContext from 'react-native-safe-area-context';
import TabsLayout from '@/app/(tabs)/_layout';
import ProgressScreen from '@/app/(tabs)/progress';
import { Input } from '@/components/ui/Input';
import { DarkColors } from '@/constants/theme';
import { INITIAL_USER_PROFILE } from '@/services/mockData';
import { useAuthStore } from '@/store/authStore';
import { useFitnessStore } from '@/store/fitnessStore';
import { useThemeStore } from '@/store/themeStore';
import { useWorkoutStore } from '@/store/workoutStore';
import { calculateBMI } from '@/utils/calculations';

describe('Defect Regression Suite', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('DEF-03: classifies BMI 29.9 as Overweight rather than falling through to Normal', () => {
    // 91.6 kg / (1.75m)^2 = 29.91 -> rounds to 29.9
    const result = calculateBMI(91.6, 175);
    expect(result.bmi).toBe(29.9);
    expect(result.category).toBe('Overweight');
    expect(result.color).toBe('#F59E0B');
  });

  it('DEF-04: Input preserves internal focus border reset when external onBlur is supplied', async () => {
    const externalOnFocus = jest.fn();
    const externalOnBlur = jest.fn();

    await render(
      <Input
        testID="email-field"
        placeholder="email"
        onFocus={externalOnFocus}
        onBlur={externalOnBlur}
      />
    );

    const input = screen.getByTestId('email-field');
    const container = screen.getByTestId('email-field-container');

    await fireEvent(input, 'focus');
    expect(externalOnFocus).toHaveBeenCalledTimes(1);
    expect(StyleSheet.flatten(container.props.style).borderColor).toBe(DarkColors.primary);

    await fireEvent(input, 'blur');
    expect(externalOnBlur).toHaveBeenCalledTimes(1);
    expect(StyleSheet.flatten(container.props.style).borderColor).toBe(DarkColors.border);
  });

  it('DEF-05: ProgressScreen renders weight in lbs when preferredUnit is imperial', async () => {
    useAuthStore.setState({
      user: { ...INITIAL_USER_PROFILE, preferredUnit: 'imperial', weightKg: 80, targetWeightKg: 85 },
      isAuthenticated: true,
      isLoading: false,
    });
    useWorkoutStore.setState({ sessions: [] });
    useFitnessStore.setState({
      weightHistory: [{ id: 'w1', date: '2026-12-08', weightKg: 80 }],
      isLoading: false,
      error: null,
    });

    await render(<ProgressScreen />);

    // 80 kg -> 176.4 lbs; 85 kg -> 187.4 lbs
    expect(screen.getAllByText('176.4 lbs').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('187.4 lbs')).toBeTruthy();
  });

  it('DEF-06: themeStore registers Appearance listener at most once across repeated initializations', async () => {
    const addListenerSpy = jest.spyOn(Appearance, 'addChangeListener');

    await useThemeStore.getState().initializeTheme();
    await useThemeStore.getState().initializeTheme();

    expect(addListenerSpy.mock.calls.length).toBeLessThanOrEqual(1);
    addListenerSpy.mockRestore();
  });

  it('DEF-07: TabsLayout applies bottom safe-area inset so Android 3-button nav bar does not overlap tabs', async () => {
    const useInsetsMock = SafeAreaContext.useSafeAreaInsets as jest.Mock;
    useInsetsMock.mockReturnValueOnce({
      top: 24,
      right: 0,
      bottom: 48,
      left: 0,
    });

    await render(<TabsLayout />);

    const tabsMock = Tabs as unknown as jest.Mock;
    const lastProps = tabsMock.mock.calls[tabsMock.mock.calls.length - 1]?.[0];
    const flattenedTabBar = StyleSheet.flatten(lastProps?.screenOptions?.tabBarStyle);

    expect(flattenedTabBar.paddingBottom).toBe(48);
    expect(flattenedTabBar.height).toBe(108);
  });
});
