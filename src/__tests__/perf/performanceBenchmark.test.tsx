import React, { Profiler } from 'react';
import { act, render } from '@testing-library/react-native';
import WorkoutsScreen from '@/app/(tabs)/workouts';
import { WorkoutCard } from '@/components/workouts/WorkoutCard';
import { WorkoutRepository } from '@/services/workoutRepository';
import { WORKOUTS } from '@/services/mockData';
import { supabase } from '@/services/supabase';
import { computeWeeklyActivityFromSessions } from '@/store/fitnessStore';
import { useWorkoutStore } from '@/store/workoutStore';
import { WorkoutSession } from '@/types';

jest.mock('@/services/supabase', () => ({
  isSupabaseConfigured: jest.fn(() => true),
  supabase: {
    from: jest.fn(),
  },
}));

const mockFrom = supabase.from as jest.Mock;

describe('Performance Profiling & Benchmarks', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useWorkoutStore.setState({
      workouts: WORKOUTS,
      activeWorkout: null,
      restTimer: { active: false, remainingSeconds: 0, targetSeconds: 60, isPaused: false },
    });
  });

  it('measures WorkoutsScreen and WorkoutCard re-renders during 10 timer ticks', async () => {
    let workoutsScreenRenders = 0;
    let workoutCardRenders = 0;

    await render(
      <>
        <Profiler
          id="WorkoutsScreen"
          onRender={() => {
            workoutsScreenRenders += 1;
          }}
        >
          <WorkoutsScreen />
        </Profiler>
        <Profiler
          id="WorkoutCard"
          onRender={() => {
            workoutCardRenders += 1;
          }}
        >
          <WorkoutCard workout={WORKOUTS[0]} />
        </Profiler>
      </>
    );

    const baselineScreenRenders = workoutsScreenRenders;
    const baselineCardRenders = workoutCardRenders;

    // Start workout + rest timer and simulate 10 one-second ticks
    await act(async () => {
      useWorkoutStore.getState().startWorkout(WORKOUTS[0]);
      useWorkoutStore.getState().startRestTimer(60);
    });

    for (let i = 0; i < 10; i++) {
      await act(async () => {
        useWorkoutStore.getState().tickWorkoutTimer();
        useWorkoutStore.getState().tickRestTimer();
      });
    }

    const extraScreenRenders = workoutsScreenRenders - baselineScreenRenders;
    const extraCardRenders = workoutCardRenders - baselineCardRenders;

    console.log(
      `[PERF-RENDER] WorkoutsScreen extra renders during 10 ticks: ${extraScreenRenders}`
    );
    console.log(
      `[PERF-RENDER] WorkoutCard extra renders during 10 ticks: ${extraCardRenders}`
    );

    expect(workoutsScreenRenders).toBeGreaterThanOrEqual(1);
    expect(workoutCardRenders).toBeGreaterThanOrEqual(1);
  });

  it('inspects WorkoutRepository query projection and pagination behavior', async () => {
    const rangeMock = jest.fn(async (_from: number, _to: number) => ({ data: [], error: null }));
    const orderMock = jest.fn(() => ({ range: rangeMock }));
    const eqMock = jest.fn(() => ({ order: orderMock }));
    const selectMock = jest.fn((_cols: string) => ({ eq: eqMock }));
    mockFrom.mockReturnValue({ select: selectMock });

    await WorkoutRepository.fetchSessions('user-perf');

    const selectedColumns = selectMock.mock.calls[0]?.[0] ?? 'unknown';
    const usedRange = rangeMock.mock.calls.length > 0;
    console.log(`[PERF-QUERY] workout_sessions select="${selectedColumns}" paginated=${usedRange}`);
    expect(selectMock).toHaveBeenCalledTimes(1);
    expect(selectedColumns).not.toBe('*');
    expect(usedRange).toBe(true);
  });

  it('benchmarks computeWeeklyActivityFromSessions across 5,000 sessions', () => {
    const sessions: WorkoutSession[] = Array.from({ length: 5000 }, (_, i) => {
      const d = new Date('2026-12-08T12:00:00Z');
      d.setDate(d.getDate() - (i % 14));
      const iso = d.toISOString();
      return {
        id: `s_${i}`,
        workoutTitle: 'Perf Test',
        startedAt: iso,
        completedAt: iso,
        durationSeconds: 1800,
        caloriesBurned: 240,
        totalVolumeKg: 3000,
        exercises: [],
      };
    });

    const start = performance.now();
    for (let r = 0; r < 20; r++) {
      computeWeeklyActivityFromSessions(sessions, new Date('2026-12-08T18:00:00Z'));
    }
    const elapsedMs = Number((performance.now() - start).toFixed(2));
    console.log(`[PERF-ALGO] computeWeeklyActivityFromSessions (5000 sessions x 20 runs): ${elapsedMs} ms`);
    expect(elapsedMs).toBeGreaterThanOrEqual(0);
  });
});
