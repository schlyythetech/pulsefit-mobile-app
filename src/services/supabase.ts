import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? '';

/**
 * Checks whether valid Supabase environment variables are present.
 * Only the public anon key is ever permitted in client code.
 */
export const isSupabaseConfigured = (): boolean => {
  return Boolean(
    SUPABASE_URL &&
      SUPABASE_ANON_KEY &&
      SUPABASE_URL.startsWith('https://') &&
      !SUPABASE_URL.includes('your-project') &&
      !SUPABASE_ANON_KEY.includes('your-anon-key')
  );
};

export const getSupabaseConfigStatus = (): {
  configured: boolean;
  reason?: string;
} => {
  if (!SUPABASE_URL || SUPABASE_URL.includes('your-project')) {
    return { configured: false, reason: 'EXPO_PUBLIC_SUPABASE_URL is not configured.' };
  }
  if (!SUPABASE_ANON_KEY || SUPABASE_ANON_KEY.includes('your-anon-key')) {
    return { configured: false, reason: 'EXPO_PUBLIC_SUPABASE_ANON_KEY is not configured.' };
  }
  if (!SUPABASE_URL.startsWith('https://')) {
    return { configured: false, reason: 'EXPO_PUBLIC_SUPABASE_URL must use HTTPS.' };
  }
  return { configured: true };
};

export const supabase = createClient(
  SUPABASE_URL || 'https://placeholder.supabase.co',
  SUPABASE_ANON_KEY || 'placeholder-anon-key',
  {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  }
);
