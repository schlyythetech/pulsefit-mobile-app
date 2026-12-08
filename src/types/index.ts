export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';

export type FitnessGoal =
  | 'weight_loss'
  | 'muscle_gain'
  | 'strength'
  | 'endurance'
  | 'general_fitness';

export type MuscleGroup =
  | 'chest'
  | 'back'
  | 'legs'
  | 'shoulders'
  | 'arms'
  | 'core'
  | 'full_body'
  | 'cardio';

export type EquipmentType =
  | 'barbell'
  | 'dumbbell'
  | 'machine'
  | 'cable'
  | 'bodyweight'
  | 'kettlebell'
  | 'none';

export type WorkoutCategory =
  | 'strength'
  | 'cardio'
  | 'full_body'
  | 'upper_body'
  | 'lower_body'
  | 'core'
  | 'hiit';

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  fitnessGoal: FitnessGoal;
  experienceLevel: ExperienceLevel;
  heightCm: number;
  weightKg: number;
  targetWeightKg?: number;
  preferredWorkoutDays: string[];
  preferredUnit: 'metric' | 'imperial';
  notificationsEnabled: boolean;
  restTimerSound: boolean;
  onboardingCompleted: boolean;
  createdAt: string;
}

export interface Exercise {
  id: string;
  name: string;
  category: MuscleGroup;
  targetMuscle: string;
  secondaryMuscles?: string[];
  equipment: EquipmentType;
  difficulty: ExperienceLevel;
  instructions: string[];
  tips: string[];
  defaultSets: number;
  defaultReps: number;
  defaultRestSeconds: number;
  imageUrl?: string;
  caloriesPerMinute: number;
}

export interface WorkoutExercise {
  exerciseId: string;
  exercise: Exercise;
  targetSets: number;
  targetReps: number;
  restSeconds: number;
}

export interface Workout {
  id: string;
  title: string;
  description: string;
  category: WorkoutCategory;
  difficulty: ExperienceLevel;
  durationMinutes: number;
  estimatedCalories: number;
  targetMuscles: string[];
  exercises: WorkoutExercise[];
  imageUrl?: string;
  isPopular?: boolean;
}

export interface WorkoutSet {
  setNumber: number;
  weightKg: number;
  reps: number;
  completed: boolean;
  isPersonalRecord?: boolean;
}

export interface CompletedExercise {
  exerciseId: string;
  exerciseName: string;
  targetMuscle: string;
  sets: WorkoutSet[];
}

export interface WorkoutSession {
  id: string;
  workoutId?: string;
  workoutTitle: string;
  startedAt: string;
  completedAt: string;
  durationSeconds: number;
  caloriesBurned: number;
  exercises: CompletedExercise[];
  notes?: string;
  totalVolumeKg: number;
}

export interface WeightEntry {
  id: string;
  date: string;
  weightKg: number;
  note?: string;
}

export interface DailyActivity {
  date: string; // YYYY-MM-DD
  dayOfWeek: string;
  caloriesBurned: number;
  durationMinutes: number;
  workoutsCompleted: number;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: 'streak' | 'workouts' | 'volume' | 'milestone';
  isUnlocked: boolean;
  unlockedAt?: string;
  currentValue: number;
  targetValue: number;
}

