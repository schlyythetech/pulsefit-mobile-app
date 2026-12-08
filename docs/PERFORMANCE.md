# PulseFit — Performance Profiling & Optimization Report

## 1. Methodology

Performance bottlenecks were identified by measuring **before** applying optimizations, applying targeted fixes, and re-measuring with the exact same benchmark harness ([`src/__tests__/perf/performanceBenchmark.test.tsx`](../src/__tests__/perf/performanceBenchmark.test.tsx)):

- **Render Profiling:** React `<Profiler>` counting commits on `WorkoutsScreen` and `WorkoutCard` while `useWorkoutStore` ticks once per second (`tickWorkoutTimer` + `tickRestTimer`, 10 ticks).
- **Query Inspection:** Inspecting PostgREST `.select(...)` column projection and `.range(...)` pagination arguments on `WorkoutRepository.fetchSessions`.
- **Algorithmic Timing:** High-resolution `performance.now()` timing of `computeWeeklyActivityFromSessions()` over 5,000 workout sessions (20 iterations).

Raw logs are stored in:
- Before: [`docs/evidence/perf-before.txt`](./evidence/perf-before.txt)
- After: [`docs/evidence/perf-after.txt`](./evidence/perf-after.txt)

---

## 2. Measured Before vs. After Results

| Metric | Before Optimization | After Optimization | Improvement |
|---|---:|---:|---|
| **`WorkoutsScreen` extra renders (10 timer ticks)** | **14 renders** | **0 renders** | **-100% (eliminated render storm)** |
| **`WorkoutCard` extra renders (10 timer ticks)** | **11 renders** | **0 renders** | **-100% (eliminated render storm)** |
| **Render test execution duration** | **8,153 ms** | **1,129 ms** | **-86.2% faster** |
| **`computeWeeklyActivityFromSessions` (5,000 × 20)** | **229 ms** | **46 ms** | **-79.9% (5.0× speedup)** |
| **Supabase `workout_sessions` query projection** | `select('*')` | Explicit 11-column list | **No unused metadata columns transferred** |
| **Supabase list pagination** | Unbounded (`paginated=false`) | `.range(0, 19)` (`paginated=true`) | **Bounded 20-row page size** |
| **Database Indexes** | Primary keys only | 3 composite B-tree indexes | **Index-backed user sorting** |

---

## 3. Optimizations Applied

### 3.1 Granular Zustand Selectors (Eliminating 1-Second Re-Render Storms)
- **Root Problem:** `WorkoutsScreen`, `WorkoutCard`, `HistoryScreen`, `ProgressScreen`, and `HomeScreen` called `useWorkoutStore()` without selectors. Because `activeWorkout.durationSeconds` and `restTimer.remainingSeconds` update every second during an active session, every mounted screen and card subscribed to the store re-rendered every second.
- **Change:** Replaced whole-store destructuring with narrow selectors (e.g., `useWorkoutStore((s) => s.workouts)`, `useWorkoutStore((s) => s.activeWorkout?.workoutTitle ?? null)`).
- **Files:** `src/app/(tabs)/workouts.tsx`, `src/app/(tabs)/history.tsx`, `src/app/(tabs)/progress.tsx`, `src/app/(tabs)/index.tsx`, `src/components/workouts/WorkoutCard.tsx`.

### 3.2 Component Memoization & `FlatList` Tuning
- Wrapped `WorkoutCard`, `ExerciseCard`, `ActivityChart`, and `WeeklyStreakCard` in `React.memo`.
- Memoized list `renderItem` and `keyExtractor` callbacks with `useCallback`, and memoized derived analytics totals with `useMemo` in `ProgressScreen` and `ActivityChart`.
- Tuned `FlatList` in `workouts.tsx` and `history.tsx` with `initialNumToRender`, `maxToRenderPerBatch`, `windowSize={5}`, and `removeClippedSubviews`.

### 3.3 Single-Pass `O(N)` Weekly Activity Aggregation
- Replaced the `O(7 × N)` nested `sessions.filter(s => s.completedAt.split('T')[0] === isoDate)` loop in `computeWeeklyActivityFromSessions` (`src/store/fitnessStore.ts`) with a single `O(N)` pass over a pre-allocated 7-day `Map` using `.slice(0, 10)`.

### 3.4 Selective Column Queries, Pagination & PostgreSQL Indexes
- Replaced `select('*')` with explicit column projection constants (`PROFILE_COLUMNS`, `WORKOUT_SESSION_COLUMNS`, `WEIGHT_LOG_COLUMNS`, `USER_ACHIEVEMENT_COLUMNS`) across `authStore.ts`, `workoutRepository.ts`, and `fitnessRepository.ts`.
- Added `.range(from, to)` pagination (`pageSize = 20` for sessions, `30` for weight logs).
- Added Migration `0003` ([`supabase/migrations/202612090003_performance_indexes.sql`](../supabase/migrations/202612090003_performance_indexes.sql)) defining:
  - `idx_workout_sessions_user_completed (user_id, completed_at DESC)`
  - `idx_weight_logs_user_date (user_id, date DESC, created_at DESC)`
  - `idx_user_achievements_user (user_id)`
