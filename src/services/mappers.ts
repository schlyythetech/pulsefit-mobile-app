import { UserProfile, WeightEntry, WorkoutSession } from '@/types';
import {
  ProfileRow,
  ProfileUpdateRow,
  WeightLogInsertRow,
  WeightLogRow,
  WorkoutSessionInsertRow,
  WorkoutSessionRow,
} from '@/types/database';

export const mapProfileRowToDomain = (row: ProfileRow): UserProfile => ({
  id: row.id,
  email: row.email,
  name: row.name,
  avatarUrl: row.avatar_url ?? undefined,
  fitnessGoal: row.fitness_goal,
  experienceLevel: row.experience_level,
  heightCm: Number(row.height_cm),
  weightKg: Number(row.weight_kg),
  targetWeightKg: row.target_weight_kg !== null ? Number(row.target_weight_kg) : undefined,
  preferredWorkoutDays: Array.isArray(row.preferred_workout_days)
    ? row.preferred_workout_days
    : ['Mon', 'Wed', 'Fri'],
  preferredUnit: row.preferred_unit === 'imperial' ? 'imperial' : 'metric',
  notificationsEnabled: Boolean(row.notifications_enabled),
  restTimerSound: Boolean(row.rest_timer_sound),
  onboardingCompleted: Boolean(row.onboarding_completed),
  createdAt: row.created_at,
});

export const mapProfileUpdatesToRow = (updates: Partial<UserProfile>): ProfileUpdateRow => {
  const row: ProfileUpdateRow = {};
  if (updates.email !== undefined) row.email = updates.email;
  if (updates.name !== undefined) row.name = updates.name;
  if (updates.avatarUrl !== undefined) row.avatar_url = updates.avatarUrl || null;
  if (updates.fitnessGoal !== undefined) row.fitness_goal = updates.fitnessGoal;
  if (updates.experienceLevel !== undefined) row.experience_level = updates.experienceLevel;
  if (updates.heightCm !== undefined) row.height_cm = updates.heightCm;
  if (updates.weightKg !== undefined) row.weight_kg = updates.weightKg;
  if (updates.targetWeightKg !== undefined) row.target_weight_kg = updates.targetWeightKg ?? null;
  if (updates.preferredWorkoutDays !== undefined) {
    row.preferred_workout_days = updates.preferredWorkoutDays;
  }
  if (updates.preferredUnit !== undefined) row.preferred_unit = updates.preferredUnit;
  if (updates.notificationsEnabled !== undefined) {
    row.notifications_enabled = updates.notificationsEnabled;
  }
  if (updates.restTimerSound !== undefined) row.rest_timer_sound = updates.restTimerSound;
  if (updates.onboardingCompleted !== undefined) {
    row.onboarding_completed = updates.onboardingCompleted;
  }
  return row;
};

export const mapWorkoutSessionRowToDomain = (row: WorkoutSessionRow): WorkoutSession => ({
  id: row.id,
  workoutId: row.workout_id ?? undefined,
  workoutTitle: row.workout_title,
  startedAt: row.started_at,
  completedAt: row.completed_at,
  durationSeconds: Number(row.duration_seconds),
  caloriesBurned: Number(row.calories_burned),
  totalVolumeKg: Number(row.total_volume_kg),
  exercises: Array.isArray(row.exercises) ? row.exercises : [],
  notes: row.notes ?? undefined,
});

export const mapWorkoutSessionToInsertRow = (
  session: Omit<WorkoutSession, 'id'>,
  userId: string
): WorkoutSessionInsertRow => ({
  user_id: userId,
  workout_id: session.workoutId ?? null,
  workout_title: session.workoutTitle,
  started_at: session.startedAt,
  completed_at: session.completedAt,
  duration_seconds: session.durationSeconds,
  calories_burned: session.caloriesBurned,
  total_volume_kg: session.totalVolumeKg,
  exercises: session.exercises,
  notes: session.notes ?? null,
});

export const mapWeightLogRowToDomain = (row: WeightLogRow): WeightEntry => ({
  id: row.id,
  date: row.date,
  weightKg: Number(row.weight_kg),
  note: row.note ?? undefined,
});

export const mapWeightLogToInsertRow = (
  entry: Omit<WeightEntry, 'id'>,
  userId: string
): WeightLogInsertRow => ({
  user_id: userId,
  date: entry.date,
  weight_kg: entry.weightKg,
  note: entry.note ?? null,
});

export const getErrorMessage = (err: unknown, fallback = 'An unexpected error occurred'): string => {
  if (err instanceof Error && err.message) {
    return err.message;
  }
  if (typeof err === 'object' && err !== null && 'message' in err) {
    const msg = (err as { message: unknown }).message;
    if (typeof msg === 'string' && msg.length > 0) {
      return msg;
    }
  }
  return fallback;
};
