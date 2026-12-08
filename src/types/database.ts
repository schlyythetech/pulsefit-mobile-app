import { CompletedExercise, ExperienceLevel, FitnessGoal } from './index';

/**
 * Raw PostgreSQL row shapes (snake_case) matching supabase/migrations/*.sql.
 */

export interface ProfileRow {
  id: string;
  email: string;
  name: string;
  avatar_url: string | null;
  fitness_goal: FitnessGoal;
  experience_level: ExperienceLevel;
  height_cm: number;
  weight_kg: number;
  target_weight_kg: number | null;
  preferred_workout_days: string[];
  preferred_unit: 'metric' | 'imperial';
  notifications_enabled: boolean;
  rest_timer_sound: boolean;
  onboarding_completed: boolean;
  created_at: string;
  updated_at?: string;
}

export type ProfileUpdateRow = Partial<Omit<ProfileRow, 'id' | 'created_at' | 'updated_at'>>;

export interface WorkoutSessionRow {
  id: string;
  user_id: string;
  workout_id: string | null;
  workout_title: string;
  started_at: string;
  completed_at: string;
  duration_seconds: number;
  calories_burned: number;
  total_volume_kg: number;
  exercises: CompletedExercise[];
  notes: string | null;
  created_at?: string;
}

export type WorkoutSessionInsertRow = Omit<WorkoutSessionRow, 'id' | 'created_at'>;

export interface WeightLogRow {
  id: string;
  user_id: string;
  date: string;
  weight_kg: number;
  note: string | null;
  created_at?: string;
}

export type WeightLogInsertRow = Omit<WeightLogRow, 'id' | 'created_at'>;

export interface UserAchievementRow {
  id: string;
  user_id: string;
  achievement_id: string;
  unlocked_at: string;
  created_at?: string;
}
