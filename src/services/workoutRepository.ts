import { supabase } from '@/services/supabase';
import {
  mapWorkoutSessionRowToDomain,
  mapWorkoutSessionToInsertRow,
} from '@/services/mappers';
import { WorkoutSession } from '@/types';
import { WorkoutSessionRow } from '@/types/database';

export const WORKOUT_SESSION_COLUMNS =
  'id,user_id,workout_id,workout_title,started_at,completed_at,duration_seconds,calories_burned,total_volume_kg,exercises,notes';

export const DEFAULT_SESSION_PAGE_SIZE = 20;

export const WorkoutRepository = {
  async fetchSessions(
    userId: string,
    page = 0,
    pageSize = DEFAULT_SESSION_PAGE_SIZE
  ): Promise<WorkoutSession[]> {
    const from = page * pageSize;
    const to = from + pageSize - 1;

    const { data, error } = await supabase
      .from('workout_sessions')
      .select(WORKOUT_SESSION_COLUMNS)
      .eq('user_id', userId)
      .order('completed_at', { ascending: false })
      .range(from, to);

    if (error) {
      throw new Error(`Failed to fetch workout sessions: ${error.message}`);
    }

    return ((data ?? []) as WorkoutSessionRow[]).map(mapWorkoutSessionRowToDomain);
  },

  async createSession(
    session: Omit<WorkoutSession, 'id'>,
    userId: string
  ): Promise<WorkoutSession> {
    const payload = mapWorkoutSessionToInsertRow(session, userId);

    const { data, error } = await supabase
      .from('workout_sessions')
      .insert(payload)
      .select(WORKOUT_SESSION_COLUMNS)
      .single();

    if (error || !data) {
      throw new Error(`Failed to save workout session: ${error?.message ?? 'No row returned'}`);
    }

    return mapWorkoutSessionRowToDomain(data as WorkoutSessionRow);
  },

  async updateSessionNotes(
    sessionId: string,
    userId: string,
    notes: string
  ): Promise<WorkoutSession> {
    const { data, error } = await supabase
      .from('workout_sessions')
      .update({ notes: notes.trim() || null })
      .eq('id', sessionId)
      .eq('user_id', userId)
      .select(WORKOUT_SESSION_COLUMNS)
      .single();

    if (error || !data) {
      throw new Error(`Failed to update workout notes: ${error?.message ?? 'Session not found'}`);
    }

    return mapWorkoutSessionRowToDomain(data as WorkoutSessionRow);
  },

  async deleteSession(sessionId: string, userId: string): Promise<void> {
    const { error } = await supabase
      .from('workout_sessions')
      .delete()
      .eq('id', sessionId)
      .eq('user_id', userId);

    if (error) {
      throw new Error(`Failed to delete workout session: ${error.message}`);
    }
  },
};
