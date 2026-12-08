import { getErrorMessage } from '@/services/mappers';
import { EXERCISES, INITIAL_USER_PROFILE, RECENT_SESSIONS, WORKOUTS } from '@/services/mockData';
import { NotificationService } from '@/services/notifications';
import { StorageService } from '@/services/storage';
import { isSupabaseConfigured } from '@/services/supabase';
import { WorkoutRepository } from '@/services/workoutRepository';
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
  isMutating: boolean;
  error: string | null;

  // Initialization & CRUD
  loadStore: (userId?: string, isGuest?: boolean) => Promise<void>;
  resetUserData: () => void;
  clearError: () => void;

  // Active workout flow
  startWorkout: (workout: Workout) => void;
  startCustomWorkout: (title: string, selectedExercises: Exercise[]) => void;
  pauseWorkout: () => void;
  resumeWorkout: () => void;
  cancelWorkout: () => void;
  finishWorkout: (
    notes?: string,
    userId?: string,
    isGuest?: boolean
  ) => Promise<WorkoutSession | null>;
  updateSessionNotes: (
    sessionId: string,
    notes: string,
    userId?: string,
    isGuest?: boolean
  ) => Promise<boolean>;
  deleteSession: (
    sessionId: string,
    userId?: string,
    isGuest?: boolean
  ) => Promise<boolean>;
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

const DEFAULT_REST_TIMER: RestTimerState = {
  active: false,
  remainingSeconds: 0,
  targetSeconds: 60,
  isPaused: false,
};

export const useWorkoutStore = create<WorkoutStoreState>((set, get) => ({
  workouts: WORKOUTS,
  exercises: EXERCISES,
  sessions: [],
  activeWorkout: null,
  restTimer: DEFAULT_REST_TIMER,
  isLoading: false,
  isMutating: false,
  error: null,

  clearError: () => set({ error: null }),

  resetUserData: () =>
    set({
      sessions: [],
      activeWorkout: null,
      restTimer: DEFAULT_REST_TIMER,
      error: null,
    }),

  loadStore: async (userId?: string, isGuest = false) => {
    set({ isLoading: true, error: null });
    try {
      if (isSupabaseConfigured() && userId && !isGuest) {
        const remoteSessions = await WorkoutRepository.fetchSessions(userId);
        await StorageService.set(StorageService.KEYS.WORKOUT_SESSIONS, remoteSessions);
        set({
          sessions: remoteSessions,
          workouts: WORKOUTS,
          exercises: EXERCISES,
          isLoading: false,
        });
        return;
      }

      const fallback =
        isGuest || userId === INITIAL_USER_PROFILE.id ? RECENT_SESSIONS : [];
      const storedSessions = await StorageService.get<WorkoutSession[]>(
        StorageService.KEYS.WORKOUT_SESSIONS,
        fallback
      );

      set({
        sessions: storedSessions,
        workouts: WORKOUTS,
        exercises: EXERCISES,
        isLoading: false,
      });
    } catch (err: unknown) {
      // Fallback to cached local data while surfacing the remote error
      const cached = await StorageService.get<WorkoutSession[]>(
        StorageService.KEYS.WORKOUT_SESSIONS,
        []
      );
      set({
        sessions: cached,
        isLoading: false,
        error: getErrorMessage(err, 'Failed to load workout sessions'),
      });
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
      restTimer: DEFAULT_REST_TIMER,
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
      restTimer: DEFAULT_REST_TIMER,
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
      restTimer: DEFAULT_REST_TIMER,
    });
  },

  finishWorkout: async (
    notes?: string,
    userId?: string,
    isGuest = false
  ): Promise<WorkoutSession | null> => {
    const active = get().activeWorkout;
    if (!active) return null;

    set({ isMutating: true, error: null });

    let totalVolumeKg = 0;
    active.exercises.forEach((ex) => {
      ex.sets.forEach((workoutSet) => {
        if (workoutSet.completed) {
          totalVolumeKg += (workoutSet.weightKg || 0) * (workoutSet.reps || 0);
        }
      });
    });

    const minutes = Math.max(1, Math.round(active.durationSeconds / 60));
    const caloriesBurned = Math.round(minutes * 7.5);

    const sessionDraft: Omit<WorkoutSession, 'id'> = {
      workoutId: active.workoutId,
      workoutTitle: active.workoutTitle,
      startedAt: active.startedAt,
      completedAt: new Date().toISOString(),
      durationSeconds: active.durationSeconds,
      caloriesBurned,
      exercises: active.exercises,
      notes: notes?.trim() || undefined,
      totalVolumeKg,
    };

    try {
      let savedSession: WorkoutSession;

      if (isSupabaseConfigured() && userId && !isGuest) {
        savedSession = await WorkoutRepository.createSession(sessionDraft, userId);
      } else {
        savedSession = {
          id: `ses_${Date.now()}`,
          ...sessionDraft,
        };
      }

      const updatedSessions = [savedSession, ...get().sessions];
      await StorageService.set(StorageService.KEYS.WORKOUT_SESSIONS, updatedSessions);

      set({
        sessions: updatedSessions,
        activeWorkout: null,
        restTimer: DEFAULT_REST_TIMER,
        isMutating: false,
      });

      return savedSession;
    } catch (err: unknown) {
      set({
        isMutating: false,
        error: getErrorMessage(err, 'Failed to save workout session'),
      });
      return null;
    }
  },

  updateSessionNotes: async (
    sessionId: string,
    notes: string,
    userId?: string,
    isGuest = false
  ): Promise<boolean> => {
    set({ isMutating: true, error: null });
    try {
      let updatedItem: WorkoutSession | null = null;

      if (isSupabaseConfigured() && userId && !isGuest) {
        updatedItem = await WorkoutRepository.updateSessionNotes(sessionId, userId, notes);
      }

      const updatedSessions = get().sessions.map((s) =>
        s.id === sessionId
          ? updatedItem ?? { ...s, notes: notes.trim() || undefined }
          : s
      );

      await StorageService.set(StorageService.KEYS.WORKOUT_SESSIONS, updatedSessions);
      set({ sessions: updatedSessions, isMutating: false });
      return true;
    } catch (err: unknown) {
      set({
        isMutating: false,
        error: getErrorMessage(err, 'Failed to update workout notes'),
      });
      return false;
    }
  },

  deleteSession: async (
    sessionId: string,
    userId?: string,
    isGuest = false
  ): Promise<boolean> => {
    set({ isMutating: true, error: null });
    try {
      if (isSupabaseConfigured() && userId && !isGuest) {
        await WorkoutRepository.deleteSession(sessionId, userId);
      }

      const updatedSessions = get().sessions.filter((s) => s.id !== sessionId);
      await StorageService.set(StorageService.KEYS.WORKOUT_SESSIONS, updatedSessions);
      set({ sessions: updatedSessions, isMutating: false });
      return true;
    } catch (err: unknown) {
      set({
        isMutating: false,
        error: getErrorMessage(err, 'Failed to delete workout session'),
      });
      return false;
    }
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
    if (targetEx.sets.length <= 1) return;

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
    set({ restTimer: DEFAULT_REST_TIMER });
  },

  addRestTime: (seconds: number) => {
    set((state) => ({
      restTimer: {
        ...state.restTimer,
        remainingSeconds: Math.max(0, state.restTimer.remainingSeconds + seconds),
        targetSeconds: Math.max(1, state.restTimer.targetSeconds + seconds),
      },
    }));
  },

  tickRestTimer: () => {
    const { restTimer } = get();
    if (restTimer.active && !restTimer.isPaused) {
      if (restTimer.remainingSeconds <= 1) {
        set({ restTimer: DEFAULT_REST_TIMER });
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
