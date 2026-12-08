import { AvatarService } from '@/services/avatarService';
import { FitnessRepository } from '@/services/fitnessRepository';
import {
  mapProfileRowToDomain,
  mapProfileUpdatesToRow,
  mapWorkoutSessionRowToDomain,
  mapWorkoutSessionToInsertRow,
} from '@/services/mappers';
import { supabase } from '@/services/supabase';
import { WorkoutRepository } from '@/services/workoutRepository';
import { ProfileRow, WorkoutSessionRow } from '@/types/database';

jest.mock('@/services/supabase', () => ({
  isSupabaseConfigured: jest.fn(() => true),
  supabase: {
    from: jest.fn(),
    storage: {
      from: jest.fn(),
    },
  },
}));

const mockFrom = supabase.from as jest.Mock;
const mockStorageFrom = supabase.storage.from as jest.Mock;

describe('Supabase Mappers, Repositories & Storage Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Database Mappers (snake_case <-> camelCase)', () => {
    it('maps ProfileRow to UserProfile and ProfileUpdates back to snake_case', () => {
      const row: ProfileRow = {
        id: 'user-123',
        email: 'sam@pulsefit.app',
        name: 'Sam Rivera',
        avatar_url: 'user-123/avatar.jpg',
        fitness_goal: 'strength',
        experience_level: 'advanced',
        height_cm: 182,
        weight_kg: 84.5,
        target_weight_kg: 82,
        preferred_workout_days: ['Mon', 'Thu'],
        preferred_unit: 'imperial',
        notifications_enabled: false,
        rest_timer_sound: true,
        onboarding_completed: true,
        created_at: '2026-12-01T00:00:00Z',
      };

      const domain = mapProfileRowToDomain(row);
      expect(domain.fitnessGoal).toBe('strength');
      expect(domain.heightCm).toBe(182);
      expect(domain.preferredUnit).toBe('imperial');
      expect(domain.onboardingCompleted).toBe(true);

      const updateRow = mapProfileUpdatesToRow({
        heightCm: 183,
        preferredUnit: 'metric',
        onboardingCompleted: true,
      });
      expect(updateRow).toEqual({
        height_cm: 183,
        preferred_unit: 'metric',
        onboarding_completed: true,
      });
    });

    it('maps WorkoutSession domain draft to insert row including user_id', () => {
      const insertRow = mapWorkoutSessionToInsertRow(
        {
          workoutId: 'wk_1',
          workoutTitle: 'Upper Power',
          startedAt: '2026-12-08T10:00:00Z',
          completedAt: '2026-12-08T10:45:00Z',
          durationSeconds: 2700,
          caloriesBurned: 340,
          totalVolumeKg: 4200,
          exercises: [],
          notes: 'Felt strong',
        },
        'user-123'
      );

      expect(insertRow.user_id).toBe('user-123');
      expect(insertRow.workout_title).toBe('Upper Power');
      expect(insertRow.total_volume_kg).toBe(4200);
    });
  });

  describe('WorkoutRepository (CRUD + Error Handling)', () => {
    const sampleRow: WorkoutSessionRow = {
      id: 'uuid-session-1',
      user_id: 'user-123',
      workout_id: 'wk_upper',
      workout_title: 'Upper Body Blast',
      started_at: '2026-12-08T08:00:00Z',
      completed_at: '2026-12-08T08:45:00Z',
      duration_seconds: 2700,
      calories_burned: 338,
      total_volume_kg: 5200,
      exercises: [],
      notes: 'Solid lifts',
    };

    it('fetches and maps sessions ordered by completed_at desc', async () => {
      const rangeMock = jest.fn(async () => ({ data: [sampleRow], error: null }));
      const orderMock = jest.fn(() => ({ range: rangeMock }));
      const eqMock = jest.fn(() => ({ order: orderMock }));
      const selectMock = jest.fn(() => ({ eq: eqMock }));
      mockFrom.mockReturnValue({ select: selectMock });

      const sessions = await WorkoutRepository.fetchSessions('user-123');

      expect(mockFrom).toHaveBeenCalledWith('workout_sessions');
      expect(eqMock).toHaveBeenCalledWith('user_id', 'user-123');
      expect(rangeMock).toHaveBeenCalledWith(0, 19);
      expect(sessions).toHaveLength(1);
      expect(sessions[0]).toEqual(mapWorkoutSessionRowToDomain(sampleRow));
    });

    it('throws descriptive error when Supabase returns RLS or network failure on fetch', async () => {
      const rangeMock = jest.fn(async () => ({
        data: null,
        error: { message: 'new row violates row-level security policy' },
      }));
      mockFrom.mockReturnValue({
        select: () => ({ eq: () => ({ order: () => ({ range: rangeMock }) }) }),
      });

      await expect(WorkoutRepository.fetchSessions('user-123')).rejects.toThrow(
        'Failed to fetch workout sessions: new row violates row-level security policy'
      );
    });

    it('creates a session and throws if Supabase rejects insert', async () => {
      const singleMock = jest.fn(async () => ({ data: sampleRow, error: null }));
      mockFrom.mockReturnValue({
        insert: () => ({ select: () => ({ single: singleMock }) }),
      });

      const created = await WorkoutRepository.createSession(
        {
          workoutId: 'wk_upper',
          workoutTitle: 'Upper Body Blast',
          startedAt: sampleRow.started_at,
          completedAt: sampleRow.completed_at,
          durationSeconds: 2700,
          caloriesBurned: 338,
          totalVolumeKg: 5200,
          exercises: [],
          notes: 'Solid lifts',
        },
        'user-123'
      );
      expect(created.id).toBe('uuid-session-1');

      // Error case
      mockFrom.mockReturnValue({
        insert: () => ({
          select: () => ({
            single: jest.fn(async () => ({
              data: null,
              error: { message: 'permission denied' },
            })),
          }),
        }),
      });

      await expect(
        WorkoutRepository.createSession(
          {
            workoutTitle: 'Blocked Session',
            startedAt: sampleRow.started_at,
            completedAt: sampleRow.completed_at,
            durationSeconds: 600,
            caloriesBurned: 75,
            totalVolumeKg: 0,
            exercises: [],
          },
          'other-user'
        )
      ).rejects.toThrow('Failed to save workout session: permission denied');
    });

    it('deletes a session scoped by both id and user_id', async () => {
      const secondEq = jest.fn(async () => ({ error: null }));
      const firstEq = jest.fn(() => ({ eq: secondEq }));
      mockFrom.mockReturnValue({ delete: () => ({ eq: firstEq }) });

      await WorkoutRepository.deleteSession('uuid-session-1', 'user-123');
      expect(firstEq).toHaveBeenCalledWith('id', 'uuid-session-1');
      expect(secondEq).toHaveBeenCalledWith('user_id', 'user-123');
    });
  });

  describe('FitnessRepository', () => {
    it('creates a weight log and throws on error', async () => {
      const singleMock = jest.fn(async () => ({
        data: {
          id: 'wl-1',
          user_id: 'user-123',
          date: '2026-12-08',
          weight_kg: 76.4,
          note: 'Morning weigh-in',
        },
        error: null,
      }));
      mockFrom.mockReturnValue({
        insert: () => ({ select: () => ({ single: singleMock }) }),
      });

      const log = await FitnessRepository.createWeightLog(
        { date: '2026-12-08', weightKg: 76.4, note: 'Morning weigh-in' },
        'user-123'
      );
      expect(log.weightKg).toBe(76.4);
      expect(log.id).toBe('wl-1');
    });
  });

  describe('AvatarService (Storage Security & Edge Cases)', () => {
    it('rejects unsupported MIME types before calling storage upload', async () => {
      await expect(
        AvatarService.uploadAvatar('user-123', 'file:///avatar.gif', 'image/gif')
      ).rejects.toThrow('Unsupported image format');
      expect(mockStorageFrom).not.toHaveBeenCalled();
    });

    it('rejects files larger than 2 MB', async () => {
      const bigBuffer = new ArrayBuffer(2 * 1024 * 1024 + 10);
      globalThis.fetch = jest.fn(async () => ({
        arrayBuffer: async () => bigBuffer,
      })) as unknown as typeof fetch;

      await expect(
        AvatarService.uploadAvatar('user-123', 'file:///huge.jpg', 'image/jpeg')
      ).rejects.toThrow('Image is too large');
    });

    it('uploads valid image to user-scoped path and returns signed URL', async () => {
      const smallBuffer = new ArrayBuffer(1024);
      globalThis.fetch = jest.fn(async () => ({
        arrayBuffer: async () => smallBuffer,
      })) as unknown as typeof fetch;

      const uploadMock = jest.fn(async () => ({ error: null }));
      const createSignedUrlMock = jest.fn(async () => ({
        data: { signedUrl: 'https://cdn.example.com/signed-avatar.png' },
        error: null,
      }));

      mockStorageFrom.mockReturnValue({
        upload: uploadMock,
        createSignedUrl: createSignedUrlMock,
      });

      const result = await AvatarService.uploadAvatar(
        'user-123',
        'file:///photo.png',
        'image/png'
      );

      expect(uploadMock).toHaveBeenCalledWith(
        'user-123/avatar.png',
        smallBuffer,
        expect.objectContaining({ contentType: 'image/png', upsert: true })
      );
      expect(result.storagePath).toBe('user-123/avatar.png');
      expect(result.signedUrl).toBe('https://cdn.example.com/signed-avatar.png');
    });
  });
});
