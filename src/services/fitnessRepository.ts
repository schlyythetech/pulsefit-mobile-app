import { supabase } from '@/services/supabase';
import { mapWeightLogRowToDomain, mapWeightLogToInsertRow } from '@/services/mappers';
import { WeightEntry } from '@/types';
import { UserAchievementRow, WeightLogRow } from '@/types/database';

export const WEIGHT_LOG_COLUMNS = 'id,user_id,date,weight_kg,note';
export const USER_ACHIEVEMENT_COLUMNS = 'id,user_id,achievement_id,unlocked_at';
export const DEFAULT_WEIGHT_PAGE_SIZE = 30;

export const FitnessRepository = {
  async fetchWeightLogs(
    userId: string,
    page = 0,
    pageSize = DEFAULT_WEIGHT_PAGE_SIZE
  ): Promise<WeightEntry[]> {
    const from = page * pageSize;
    const to = from + pageSize - 1;

    const { data, error } = await supabase
      .from('weight_logs')
      .select(WEIGHT_LOG_COLUMNS)
      .eq('user_id', userId)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) {
      throw new Error(`Failed to load weight logs: ${error.message}`);
    }

    return ((data ?? []) as WeightLogRow[]).map(mapWeightLogRowToDomain);
  },

  async createWeightLog(
    entry: Omit<WeightEntry, 'id'>,
    userId: string
  ): Promise<WeightEntry> {
    const payload = mapWeightLogToInsertRow(entry, userId);

    const { data, error } = await supabase
      .from('weight_logs')
      .insert(payload)
      .select(WEIGHT_LOG_COLUMNS)
      .single();

    if (error || !data) {
      throw new Error(`Failed to save weight log: ${error?.message ?? 'No row returned'}`);
    }

    return mapWeightLogRowToDomain(data as WeightLogRow);
  },

  async deleteWeightLog(entryId: string, userId: string): Promise<void> {
    const { error } = await supabase
      .from('weight_logs')
      .delete()
      .eq('id', entryId)
      .eq('user_id', userId);

    if (error) {
      throw new Error(`Failed to delete weight log: ${error.message}`);
    }
  },

  async fetchUnlockedAchievements(userId: string): Promise<UserAchievementRow[]> {
    const { data, error } = await supabase
      .from('user_achievements')
      .select(USER_ACHIEVEMENT_COLUMNS)
      .eq('user_id', userId);

    if (error) {
      throw new Error(`Failed to load achievements: ${error.message}`);
    }

    return (data ?? []) as UserAchievementRow[];
  },

  async unlockAchievement(userId: string, achievementId: string): Promise<void> {
    const { error } = await supabase
      .from('user_achievements')
      .upsert(
        {
          user_id: userId,
          achievement_id: achievementId,
          unlocked_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,achievement_id' }
      );

    if (error) {
      throw new Error(`Failed to save achievement: ${error.message}`);
    }
  },
};
