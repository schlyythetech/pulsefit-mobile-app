import { computeWeeklyActivityFromSessions } from '@/store/fitnessStore';
import { WorkoutSession } from '@/types';
import { calculate1RM, calculateBMI, calculateStreak } from '@/utils/calculations';
import { formatDuration, formatVolume, formatWeight } from '@/utils/formatters';

describe('Fitness Utilities & Calculations', () => {
  describe('calculateBMI', () => {
    it('classifies underweight, normal, overweight, and obese accurately', () => {
      expect(calculateBMI(50, 175).category).toBe('Underweight');
      expect(calculateBMI(70, 175).category).toBe('Normal');
      expect(calculateBMI(85, 175).category).toBe('Overweight');
      expect(calculateBMI(100, 175).category).toBe('Obese');
    });

    it('returns Unknown for invalid zero or negative dimensions', () => {
      expect(calculateBMI(0, 175)).toEqual({ bmi: 0, category: 'Unknown', color: '#94A3B8' });
      expect(calculateBMI(75, -10)).toEqual({ bmi: 0, category: 'Unknown', color: '#94A3B8' });
    });
  });

  describe('calculate1RM', () => {
    it('returns raw weight when reps <= 1 and Brzycki estimate otherwise', () => {
      expect(calculate1RM(100, 1)).toBe(100);
      expect(calculate1RM(100, 5)).toBe(113);
    });
  });

  describe('calculateStreak', () => {
    const makeSession = (daysAgo: number): WorkoutSession => {
      const d = new Date();
      d.setDate(d.getDate() - daysAgo);
      const iso = d.toISOString();
      return {
        id: `s_${daysAgo}`,
        workoutTitle: 'Test',
        startedAt: iso,
        completedAt: iso,
        durationSeconds: 1800,
        caloriesBurned: 200,
        totalVolumeKg: 1000,
        exercises: [],
      };
    };

    it('returns 0 for empty sessions or stale sessions older than yesterday', () => {
      expect(calculateStreak([])).toBe(0);
      expect(calculateStreak([makeSession(3)])).toBe(0);
    });

    it('counts consecutive workout days accurately', () => {
      expect(calculateStreak([makeSession(0), makeSession(1), makeSession(2)])).toBe(3);
    });
  });

  describe('Formatters', () => {
    it('formats durations including negative edge case and hours', () => {
      expect(formatDuration(-5)).toBe('00:00');
      expect(formatDuration(125)).toBe('02:05');
      expect(formatDuration(3720)).toBe('1h 2m');
    });

    it('formats weights and volume in both metric and imperial units', () => {
      expect(formatWeight(80, 'metric')).toBe('80.0 kg');
      expect(formatWeight(80, 'imperial')).toBe('176.4 lbs');
      expect(formatVolume(1000, 'metric')).toBe('1,000 kg');
      expect(formatVolume(1000, 'imperial')).toBe('2,205 lbs');
    });
  });

  describe('computeWeeklyActivityFromSessions', () => {
    it('returns 7 days of zeroed activity when there are no sessions', () => {
      const weekly = computeWeeklyActivityFromSessions([], new Date('2026-12-08T12:00:00Z'));
      expect(weekly).toHaveLength(7);
      expect(weekly.every((d) => d.workoutsCompleted === 0)).toBe(true);
    });

    it('aggregates duration and calories for multiple workouts on the same day', () => {
      const sessions: WorkoutSession[] = [
        {
          id: '1',
          workoutTitle: 'Morning Push',
          startedAt: '2026-12-08T07:00:00Z',
          completedAt: '2026-12-08T07:30:00Z',
          durationSeconds: 1800,
          caloriesBurned: 225,
          totalVolumeKg: 2500,
          exercises: [],
        },
        {
          id: '2',
          workoutTitle: 'Evening Core',
          startedAt: '2026-12-08T18:00:00Z',
          completedAt: '2026-12-08T18:15:00Z',
          durationSeconds: 900,
          caloriesBurned: 112,
          totalVolumeKg: 0,
          exercises: [],
        },
      ];

      const weekly = computeWeeklyActivityFromSessions(sessions, new Date('2026-12-08T20:00:00Z'));
      const todayBucket = weekly.find((d) => d.date === '2026-12-08');
      expect(todayBucket?.workoutsCompleted).toBe(2);
      expect(todayBucket?.durationMinutes).toBe(45);
      expect(todayBucket?.caloriesBurned).toBe(337);
    });
  });
});
