import { EXERCISES, RECENT_SESSIONS, WORKOUTS } from '@/services/mockData';
import { NotificationService } from '@/services/notifications';
import { StorageService } from '@/services/storage';
import { isSupabaseConfigured, supabase } from '@/services/supabase';
import { CompletedExercise, Exercise, Workout, WorkoutSession, WorkoutSet } from '@/types';
import { create } from 'zustand';

interface ActiveWorkoutState {
  workoutId?: string;
  workoutTitle: string;
  durationSeconds: number;
  isPaused: boolean;
  currentExerciseIndex: number;
  exercises: CompletedExercise[];
  startedAt: string;
}

interface RestTimerState {
  active: boolean;
  remainingSeconds: number;
  targetSeconds: number;
  isPaused: boolean;
}

interface WorkoutStoreState {
  workouts: Workout[];
  exercises: Exercise[];
  sessions: WorkoutSession[];
  activeWorkout: ActiveWorkoutState | null;
  restTimer: RestTimerState;
  isLoading: boolean;

  // Initialization
  loadStore: () => Promise<void>;

  // Active workout flow
  startWorkout: (workout: Workout) => void;
  startCustomWorkout: (title: string, selectedExercises: Exercise[]) => void;
  pauseWorkout: () => void;
  resumeWorkout: () => void;
  cancelWorkout: () => void;
  finishWorkout: (notes?: string) => Promise<WorkoutSession | null>;
  tickWorkoutTimer: () => void;

  // Exercise and set logging
  setCurrentExerciseIndex: (index: number) => void;
  nextExercise: () => void;
  previousExercise: () => void;
  logSet: (
    exerciseIndex: number,
    setIndex: number,
    weightKg: number,
    reps: number,
    completed: boolean
  ) => void;
  addSet: (exerciseIndex: number) => void;
  removeSet: (exerciseIndex: number, setIndex: number) => void;

  // Rest timer
  startRestTimer: (seconds: number) => void;
  pauseRestTimer: () => void;
  resumeRestTimer: () => void;
  skipRestTimer: () => void;
  addRestTime: (seconds: number) => void;
  tickRestTimer: () => void;

  // Exercise search & filter
  getExerciseById: (id: string) => Exercise | undefined;
  getWorkoutById: (id: string) => Workout | undefined;
}

export const useWorkoutStore = create<WorkoutStoreState>((set, get) => ({
  workouts: WORKOUTS,
  exercises: EXERCISES,
  sessions: RECENT_SESSIONS,
  activeWorkout: null,
  restTimer: {
    active: false,
    remainingSeconds: 0,
    targetSeconds: 60,
    isPaused: false,
  },
  isLoading: false,

  loadStore: async () => {
    set({ isLoading: true });
    try {
      const storedSessions = await StorageService.get<WorkoutSession[]>(
        StorageService.KEYS.WORKOUT_SESSIONS,
        RECENT_SESSIONS
      );

      set({
        sessions: storedSessions,
        workouts: WORKOUTS,
        exercises: EXERCISES,
        isLoading: false,
      });
    } catch (e) {
      console.warn('[WorkoutStore] Load error:', e);
      set({ sessions: RECENT_SESSIONS, isLoading: false });
    }
  },

  startWorkout: (workout: Workout) => {
    const exercises: CompletedExercise[] = workout.exercises.map((item) => {
      const sets: WorkoutSet[] = Array.from({ length: item.targetSets }).map((_, idx) => ({
        setNumber: idx + 1,
        weightKg: item.exercise.equipment === 'bodyweight' ? 0 : 20,
        reps: item.targetReps,
        completed: false,
      }));

      return {
        exerciseId: item.exerciseId,
        exerciseName: item.exercise.name,
        targetMuscle: item.exercise.targetMuscle,
        sets,
      };
    });

    set({
      activeWorkout: {
        workoutId: workout.id,
        workoutTitle: workout.title,
        durationSeconds: 0,
        isPaused: false,
        currentExerciseIndex: 0,
        exercises,
        startedAt: new Date().toISOString(),
      },
      restTimer: {
        active: false,
        remainingSeconds: 0,
        targetSeconds: 60,
        isPaused: false,
      },
    });
  },

  startCustomWorkout: (title: string, selectedExercises: Exercise[]) => {
    const exercises: CompletedExercise[] = selectedExercises.map((ex) => ({
      exerciseId: ex.id,
      exerciseName: ex.name,
      targetMuscle: ex.targetMuscle,
      sets: Array.from({ length: ex.defaultSets || 3 }).map((_, idx) => ({
        setNumber: idx + 1,
        weightKg: ex.equipment === 'bodyweight' ? 0 : 20,
        reps: ex.defaultReps || 10,
        completed: false,
      })),
    }));

    set({
      activeWorkout: {
        workoutTitle: title || 'Custom Workout',
        durationSeconds: 0,
        isPaused: false,
        currentExerciseIndex: 0,
        exercises,
        startedAt: new Date().toISOString(),
      },
      restTimer: {
        active: false,
        remainingSeconds: 0,
        targetSeconds: 60,
        isPaused: false,
      },
    });
  },

  pauseWorkout: () => {
    const active = get().activeWorkout;
    if (active) {
      set({ activeWorkout: { ...active, isPaused: true } });
    }
  },

  resumeWorkout: () => {
    const active = get().activeWorkout;
    if (active) {
      set({ activeWorkout: { ...active, isPaused: false } });
    }
  },

  cancelWorkout: () => {
    set({
      activeWorkout: null,
      restTimer: {
        active: false,
        remainingSeconds: 0,
        targetSeconds: 60,
        isPaused: false,
      },
    });
  },

  finishWorkout: async (notes?: string): Promise<WorkoutSession | null> => {
    const active = get().activeWorkout;
    if (!active) return null;

    // Calculate total volume (sum of weight * reps for completed sets)
    let totalVolumeKg = 0;
    let completedSetsCount = 0;

    active.exercises.forEach((ex) => {
      ex.sets.forEach((set) => {
        if (set.completed) {
          completedSetsCount += 1;
          totalVolumeKg += (set.weightKg || 0) * (set.reps || 0);
        }
      });
    });

    // Approximate calories: ~7 cal/min based on duration
    const minutes = Math.max(1, Math.round(active.durationSeconds / 60));
    const caloriesBurned = Math.round(minutes * 7.5);

    const completedSession: WorkoutSession = {
      id: `ses_${Date.now()}`,
      workoutId: active.workoutId,
      workoutTitle: active.workoutTitle,
      startedAt: active.startedAt,
      completedAt: new Date().toISOString(),
      durationSeconds: active.durationSeconds,
      caloriesBurned,
      exercises: active.exercises,
      notes,
      totalVolumeKg,
    };

    const updatedSessions = [completedSession, ...get().sessions];
    set({
      sessions: updatedSessions,
      activeWorkout: null,
      restTimer: {
        active: false,
        remainingSeconds: 0,
        targetSeconds: 60,
        isPaused: false,
      },
    });

    await StorageService.set(StorageService.KEYS.WORKOUT_SESSIONS, updatedSessions);

    if (isSupabaseConfigured()) {
      try {
        await supabase.from('workout_sessions').insert(completedSession);
      } catch (err) {
        console.warn('[WorkoutStore] Supabase session sync skipped:', err);
      }
    }

    return completedSession;
  },

  tickWorkoutTimer: () => {
    const active = get().activeWorkout;
    if (active && !active.isPaused) {
      set({
        activeWorkout: {
          ...active,
          durationSeconds: active.durationSeconds + 1,
        },
      });
    }
  },

  setCurrentExerciseIndex: (index: number) => {
    const active = get().activeWorkout;
    if (active && index >= 0 && index < active.exercises.length) {
      set({
        activeWorkout: {
          ...active,
          currentExerciseIndex: index,
        },
      });
    }
  },

  nextExercise: () => {
    const active = get().activeWorkout;
    if (active && active.currentExerciseIndex < active.exercises.length - 1) {
      set({
        activeWorkout: {
          ...active,
          currentExerciseIndex: active.currentExerciseIndex + 1,
        },
      });
    }
  },

  previousExercise: () => {
    const active = get().activeWorkout;
    if (active && active.currentExerciseIndex > 0) {
      set({
        activeWorkout: {
          ...active,
          currentExerciseIndex: active.currentExerciseIndex - 1,
        },
      });
    }
  },

  logSet: (
    exerciseIndex: number,
    setIndex: number,
    weightKg: number,
    reps: number,
    completed: boolean
  ) => {
    const active = get().activeWorkout;
    if (!active) return;

    const newExercises = [...active.exercises];
    const targetEx = { ...newExercises[exerciseIndex] };
    const targetSets = [...targetEx.sets];

    const prevCompleted = targetSets[setIndex]?.completed;
    targetSets[setIndex] = {
      ...targetSets[setIndex],
      weightKg,
      reps,
      completed,
    };
    targetEx.sets = targetSets;
    newExercises[exerciseIndex] = targetEx;

    set({
      activeWorkout: {
        ...active,
        exercises: newExercises,
      },
    });

    // Auto-trigger rest timer if a set was just checked as completed
    if (completed && !prevCompleted) {
      const exDef = get().getExerciseById(targetEx.exerciseId);
      const restSecs = exDef?.defaultRestSeconds || 60;
      get().startRestTimer(restSecs);
    }
  },

  addSet: (exerciseIndex: number) => {
    const active = get().activeWorkout;
    if (!active) return;

    const newExercises = [...active.exercises];
    const targetEx = { ...newExercises[exerciseIndex] };
    const prevSet = targetEx.sets[targetEx.sets.length - 1];

    const newSet: WorkoutSet = {
      setNumber: targetEx.sets.length + 1,
      weightKg: prevSet?.weightKg || 20,
      reps: prevSet?.reps || 10,
      completed: false,
    };

    targetEx.sets = [...targetEx.sets, newSet];
    newExercises[exerciseIndex] = targetEx;

    set({
      activeWorkout: {
        ...active,
        exercises: newExercises,
      },
    });
  },

  removeSet: (exerciseIndex: number, setIndex: number) => {
    const active = get().activeWorkout;
    if (!active) return;

    const newExercises = [...active.exercises];
    const targetEx = { ...newExercises[exerciseIndex] };
    if (targetEx.sets.length <= 1) return; // Keep at least 1 set

    targetEx.sets = targetEx.sets
      .filter((_, idx) => idx !== setIndex)
      .map((s, idx) => ({ ...s, setNumber: idx + 1 }));

    newExercises[exerciseIndex] = targetEx;

    set({
      activeWorkout: {
        ...active,
        exercises: newExercises,
      },
    });
  },

  startRestTimer: (seconds: number) => {
    set({
      restTimer: {
        active: true,
        remainingSeconds: seconds,
        targetSeconds: seconds,
        isPaused: false,
      },
    });
  },

  pauseRestTimer: () => {
    set((state) => ({
      restTimer: { ...state.restTimer, isPaused: true },
    }));
  },

  resumeRestTimer: () => {
    set((state) => ({
      restTimer: { ...state.restTimer, isPaused: false },
    }));
  },

  skipRestTimer: () => {
    set({
      restTimer: {
        active: false,
        remainingSeconds: 0,
        targetSeconds: 60,
        isPaused: false,
      },
    });
  },

  addRestTime: (seconds: number) => {
    set((state) => ({
      restTimer: {
        ...state.restTimer,
        remainingSeconds: Math.max(0, state.restTimer.remainingSeconds + seconds),
        targetSeconds: state.restTimer.targetSeconds + seconds,
      },
    }));
  },

  tickRestTimer: () => {
    const { restTimer } = get();
    if (restTimer.active && !restTimer.isPaused) {
      if (restTimer.remainingSeconds <= 1) {
        set({
          restTimer: {
            active: false,
            remainingSeconds: 0,
            targetSeconds: 60,
            isPaused: false,
          },
        });
        NotificationService.sendRestTimerFinishedNotification();
      } else {
        set({
          restTimer: {
            ...restTimer,
            remainingSeconds: restTimer.remainingSeconds - 1,
          },
        });
      }
    }
  },

  getExerciseById: (id: string) => {
    return get().exercises.find((e) => e.id === id);
  },

  getWorkoutById: (id: string) => {
    return get().workouts.find((w) => w.id === id);
  },
}));

