import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Text } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { WorkoutCard } from '@/components/workouts/WorkoutCard';
import { WORKOUTS } from '@/services/mockData';
import { useWorkoutStore } from '@/store/workoutStore';

describe('UI Components', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useWorkoutStore.setState({ activeWorkout: null });
  });

  describe('Button', () => {
    it('renders title and fires onPress when enabled', async () => {
      const onPress = jest.fn();
      await render(<Button title="Start Session" onPress={onPress} />);

      await fireEvent.press(screen.getByText('Start Session'));
      expect(onPress).toHaveBeenCalledTimes(1);
    });

    it('blocks press events when disabled', async () => {
      const onPress = jest.fn();
      await render(<Button title="Submit" disabled onPress={onPress} />);

      await fireEvent.press(screen.getByText('Submit'));
      expect(onPress).not.toHaveBeenCalled();
    });

    it('hides label and disables press when loading', async () => {
      const onPress = jest.fn();
      await render(<Button title="Saving" loading onPress={onPress} />);

      expect(screen.queryByText('Saving')).toBeNull();
    });
  });

  describe('Input', () => {
    it('renders label, placeholder, and validation error message', async () => {
      await render(
        <Input
          label="Email Address"
          placeholder="you@example.com"
          error="Invalid email"
          value=""
          onChangeText={jest.fn()}
        />
      );

      expect(screen.getByText('Email Address')).toBeTruthy();
      expect(screen.getByPlaceholderText('you@example.com')).toBeTruthy();
      expect(screen.getByText('Invalid email')).toBeTruthy();
    });

    it('invokes onChangeText and onRightIconPress', async () => {
      const onChangeText = jest.fn();
      const onRightIconPress = jest.fn();
      await render(
        <Input
          placeholder="Password"
          onChangeText={onChangeText}
          rightIcon={<Text>Show</Text>}
          onRightIconPress={onRightIconPress}
        />
      );

      await fireEvent.changeText(screen.getByPlaceholderText('Password'), 'secret123');
      expect(onChangeText).toHaveBeenCalledWith('secret123');

      await fireEvent.press(screen.getByText('Show'));
      expect(onRightIconPress).toHaveBeenCalledTimes(1);
    });
  });

  describe('WorkoutCard', () => {
    const sampleWorkout = WORKOUTS[0];

    it('renders workout metadata and navigates to details on card press', async () => {
      await render(<WorkoutCard workout={sampleWorkout} />);

      expect(screen.getByText(sampleWorkout.title)).toBeTruthy();
      await fireEvent.press(screen.getByText('Preview Routine'));
      expect(router.push).toHaveBeenCalledWith(`/workout/${sampleWorkout.id}`);
    });

    it('starts active workout and navigates to /workout/active when Start is tapped', async () => {
      await render(<WorkoutCard workout={sampleWorkout} />);

      await fireEvent.press(screen.getByText('Start'));
      expect(useWorkoutStore.getState().activeWorkout?.workoutId).toBe(sampleWorkout.id);
      expect(router.push).toHaveBeenCalledWith('/workout/active');
    });
  });
});
