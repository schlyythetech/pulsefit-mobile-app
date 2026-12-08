import { WorkoutSession } from '@/types';

export const calculateBMI = (
  weightKg: number,
  heightCm: number
): { bmi: number; category: string; color: string } => {
  if (heightCm <= 0 || weightKg <= 0) {
    return { bmi: 0, category: 'Unknown', color: '#94A3B8' };
  }

  const heightMeters = heightCm / 100;
  const bmi = Math.round((weightKg / (heightMeters * heightMeters)) * 10) / 10;

  let category = 'Normal';
  let color = '#10B981';

  if (bmi < 18.5) {
    category = 'Underweight';
    color = '#06B6D4';
  } else if (bmi >= 25 && bmi < 29.9) {
    category = 'Overweight';
    color = '#F59E0B';
  } else if (bmi >= 30) {
    category = 'Obese';
    color = '#EF4444';
  }

  return { bmi, category, color };
};

export const calculate1RM = (weightKg: number, reps: number): number => {
  if (reps <= 1) return weightKg;
  // Brzycki Formula
  return Math.round(weightKg / (1.0278 - 0.0278 * reps));
};

export const calculateStreak = (sessions: WorkoutSession[]): number => {
  if (!sessions || sessions.length === 0) return 0;

  // Extract unique sorted days in YYYY-MM-DD
  const dates = Array.from(
    new Set(
      sessions
        .map((s) => s.completedAt.split('T')[0])
        .filter(Boolean)
    )
  ).sort().reverse();

  if (dates.length === 0) return 0;

  let streak = 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const mostRecent = new Date(dates[0]);
  mostRecent.setHours(0, 0, 0, 0);

  const diffDays = Math.round((today.getTime() - mostRecent.getTime()) / (1000 * 60 * 60 * 24));

  // If last workout was earlier than yesterday, streak is broken
  if (diffDays > 1) {
    return 0;
  }

  let checkDate = new Date(mostRecent);
  for (let i = 0; i < dates.length; i++) {
    const sessionDate = new Date(dates[i]);
    sessionDate.setHours(0, 0, 0, 0);

    const diff = Math.round((checkDate.getTime() - sessionDate.getTime()) / (1000 * 60 * 60 * 24));
    if (diff === 0) {
      streak += 1;
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      break;
    }
  }

  return Math.max(streak, 1);
};

