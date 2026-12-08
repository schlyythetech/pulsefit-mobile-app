import React, { memo, useCallback } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight, Clock, Dumbbell, Flame, Play } from 'lucide-react-native';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { BorderRadius, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/store/themeStore';
import { useWorkoutStore } from '@/store/workoutStore';
import { Workout } from '@/types';

interface WorkoutCardProps {
  workout: Workout;
  compact?: boolean;
}

export const WorkoutCard: React.FC<WorkoutCardProps> = memo(({ workout, compact = false }) => {
  const { colors } = useTheme();
  const startWorkout = useWorkoutStore((s) => s.startWorkout);

  const handleStart = useCallback(() => {
    startWorkout(workout);
    router.push('/workout/active');
  }, [startWorkout, workout]);

  const handleViewDetails = useCallback(() => {
    router.push(`/workout/${workout.id}`);
  }, [workout.id]);

  if (compact) {
    return (
      <Card onPress={handleViewDetails} style={styles.compactCard}>
        <View style={styles.compactRow}>
          <View style={styles.compactInfo}>
            <Text style={[styles.compactTitle, { color: colors.text }]} numberOfLines={1}>
              {workout.title}
            </Text>
            <View style={styles.metaRow}>
              <View style={styles.metaItem}>
                <Clock size={12} color={colors.textSecondary} />
                <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                  {workout.durationMinutes} min
                </Text>
              </View>
              <View style={styles.metaItem}>
                <Flame size={12} color={colors.orange} />
                <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                  {workout.estimatedCalories} kcal
                </Text>
              </View>
            </View>
          </View>
          <TouchableOpacity
            style={[styles.quickStartBtn, { backgroundColor: colors.primary }]}
            onPress={handleStart}
          >
            <Play size={14} color={colors.textOnPrimary} fill={colors.textOnPrimary} />
          </TouchableOpacity>
        </View>
      </Card>
    );
  }

  return (
    <Card onPress={handleViewDetails} style={styles.card}>
      {/* Top row with difficulty badge and muscle tag */}
      <View style={styles.headerRow}>
        <Badge difficulty={workout.difficulty} label={workout.difficulty} />
        <View style={styles.muscleTags}>
          {workout.targetMuscles.slice(0, 2).map((m) => (
            <Badge key={m} label={m} variant="neutral" style={styles.tagMargin} />
          ))}
        </View>
      </View>

      {/* Title & Description */}
      <Text style={[styles.title, { color: colors.text }]}>{workout.title}</Text>
      <Text style={[styles.description, { color: colors.textSecondary }]} numberOfLines={2}>
        {workout.description}
      </Text>

      {/* Meta stats bar */}
      <View
        style={[
          styles.statsBar,
          {
            borderTopColor: colors.border,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.metaItem}>
          <Clock size={14} color={colors.primary} />
          <Text style={[styles.metaText, { color: colors.textSecondary }]}>
            {workout.durationMinutes} mins
          </Text>
        </View>
        <View style={styles.metaItem}>
          <Flame size={14} color={colors.orange} />
          <Text style={[styles.metaText, { color: colors.textSecondary }]}>
            {workout.estimatedCalories} kcal
          </Text>
        </View>
        <View style={styles.metaItem}>
          <Dumbbell size={14} color={colors.cyan} />
          <Text style={[styles.metaText, { color: colors.textSecondary }]}>
            {workout.exercises.length} exercises
          </Text>
        </View>
      </View>

      {/* Action buttons footer */}
      <View style={styles.footerRow}>
        <TouchableOpacity style={styles.detailsBtn} onPress={handleViewDetails}>
          <Text style={[styles.detailsBtnText, { color: colors.textSecondary }]}>
            Preview Routine
          </Text>
          <ChevronRight size={16} color={colors.textSecondary} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.startBtn, { backgroundColor: colors.primary }]}
          onPress={handleStart}
        >
          <Play size={14} color={colors.textOnPrimary} fill={colors.textOnPrimary} />
          <Text style={[styles.startBtnText, { color: colors.textOnPrimary }]}>Start</Text>
        </TouchableOpacity>
      </View>
    </Card>
  );
});

WorkoutCard.displayName = 'WorkoutCard';

const styles = StyleSheet.create({
  card: {
    marginBottom: Spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  muscleTags: {
    flexDirection: 'row',
  },
  tagMargin: {
    marginLeft: 6,
  },
  title: {
    fontSize: Typography.sizes.title3,
    fontWeight: Typography.weights.bold,
    marginBottom: 4,
  },
  description: {
    fontSize: Typography.sizes.caption,
    lineHeight: 18,
    marginBottom: Spacing.md,
  },
  statsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    marginBottom: Spacing.md,
  },
  metaRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: 4,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.medium,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  detailsBtnText: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.semibold,
  },
  startBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.md,
  },
  startBtnText: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.bold,
  },
  compactCard: {
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  compactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  compactInfo: {
    flex: 1,
    marginRight: Spacing.md,
  },
  compactTitle: {
    fontSize: Typography.sizes.subhead,
    fontWeight: Typography.weights.bold,
  },
  quickStartBtn: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
