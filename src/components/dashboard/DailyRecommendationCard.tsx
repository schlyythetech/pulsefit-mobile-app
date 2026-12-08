import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { Clock, Dumbbell, Flame, Play, Sparkles } from 'lucide-react-native';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { BorderRadius, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/store/themeStore';
import { useWorkoutStore } from '@/store/workoutStore';
import { Workout } from '@/types';

interface DailyRecommendationCardProps {
  workout: Workout;
}

export const DailyRecommendationCard: React.FC<DailyRecommendationCardProps> = ({
  workout,
}) => {
  const { colors, isDark } = useTheme();
  const { startWorkout } = useWorkoutStore();

  const handleStart = () => {
    startWorkout(workout);
    router.push('/workout/active');
  };

  const handleOpenDetails = () => {
    router.push(`/workout/${workout.id}`);
  };

  return (
    <Card
      highlighted
      onPress={handleOpenDetails}
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#181826' : colors.surfaceCard,
          borderColor: isDark ? 'rgba(204, 255, 0, 0.4)' : colors.primary,
        },
      ]}
    >
      <View style={styles.header}>
        <View style={[styles.tag, { backgroundColor: colors.primaryGlow }]}>
          <Sparkles size={12} color={colors.primary} />
          <Text style={[styles.tagText, { color: colors.primary }]}>TODAY'S FOCUS</Text>
        </View>
        <Badge difficulty={workout.difficulty} label={workout.difficulty} />
      </View>

      <Text style={[styles.title, { color: colors.text }]}>{workout.title}</Text>
      <Text style={[styles.description, { color: colors.textSecondary }]} numberOfLines={2}>
        {workout.description}
      </Text>

      <View style={styles.metricsRow}>
        <View style={styles.metricItem}>
          <Clock size={14} color={colors.primary} />
          <Text style={[styles.metricText, { color: colors.text }]}>
            {workout.durationMinutes} min
          </Text>
        </View>
        <View style={styles.metricItem}>
          <Flame size={14} color={colors.orange} />
          <Text style={[styles.metricText, { color: colors.text }]}>
            {workout.estimatedCalories} kcal
          </Text>
        </View>
        <View style={styles.metricItem}>
          <Dumbbell size={14} color={colors.cyan} />
          <Text style={[styles.metricText, { color: colors.text }]}>
            {workout.exercises.length} Exercises
          </Text>
        </View>
      </View>

      <TouchableOpacity
        style={[styles.startBtn, { backgroundColor: colors.primary }]}
        onPress={handleStart}
      >
        <Play size={16} color={colors.textOnPrimary} fill={colors.textOnPrimary} />
        <Text style={[styles.startBtnText, { color: colors.textOnPrimary }]}>
          Start Daily Session
        </Text>
      </TouchableOpacity>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    marginBottom: Spacing.md,
    borderWidth: 1.5,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
  },
  tagText: {
    fontSize: Typography.sizes.tiny,
    fontWeight: Typography.weights.heavy,
    letterSpacing: 0.5,
  },
  title: {
    fontSize: Typography.sizes.title2,
    fontWeight: Typography.weights.heavy,
    marginBottom: 4,
  },
  description: {
    fontSize: Typography.sizes.caption,
    lineHeight: 18,
    marginBottom: Spacing.md,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  metricItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metricText: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.semibold,
  },
  startBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  startBtnText: {
    fontSize: Typography.sizes.body,
    fontWeight: Typography.weights.heavy,
  },
});
