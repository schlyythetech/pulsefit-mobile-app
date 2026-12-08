-- ============================================================================
-- Migration 0003: Performance Indexes for Paginated User-Scoped Queries
-- ============================================================================

-- Accelerates WorkoutRepository.fetchSessions (WHERE user_id = ? ORDER BY completed_at DESC)
CREATE INDEX IF NOT EXISTS idx_workout_sessions_user_completed
  ON public.workout_sessions (user_id, completed_at DESC);

-- Accelerates FitnessRepository.fetchWeightLogs (WHERE user_id = ? ORDER BY date DESC, created_at DESC)
CREATE INDEX IF NOT EXISTS idx_weight_logs_user_date
  ON public.weight_logs (user_id, date DESC, created_at DESC);

-- Accelerates FitnessRepository.fetchUnlockedAchievements (WHERE user_id = ?)
CREATE INDEX IF NOT EXISTS idx_user_achievements_user
  ON public.user_achievements (user_id);
