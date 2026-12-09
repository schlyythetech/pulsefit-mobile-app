import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ChevronRight,
  Clock,
  Dumbbell,
  Flame,
  Play,
  Target,
} from 'lucide-react-native';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Header } from '@/components/ui/Header';
import { BorderRadius, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/store/themeStore';
import { useWorkoutStore } from '@/store/workoutStore';

export default function WorkoutDetailsScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getWorkoutById, startWorkout } = useWorkoutStore();

  const workout = getWorkoutById(id);

  if (!workout) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
        <Header title="Workout Not Found" showBack />
        <View style={styles.notFoundContainer}>
          <Text style={[styles.notFoundText, { color: colors.textSecondary }]}>
            The selected workout could not be located.
          </Text>
          <Button
            title="Back to Workouts"
            onPress={() => router.back()}
            style={{ marginTop: Spacing.lg }}
          />
        </View>
      </SafeAreaView>
    );
  }

  const handleStartWorkout = () => {
    startWorkout(workout);
    router.push('/workout/active');
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      <Header
        title={workout.title}
        showBack
        rightAction={
          <Badge difficulty={workout.difficulty} label={workout.difficulty} />
        }
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Description */}
        <Text style={[styles.description, { color: colors.textSecondary }]}>{workout.description}</Text>

        {/* Highlight Stats Row */}
        <View style={styles.metricsRow}>
          <View
            style={[
              styles.metricCard,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
              },
            ]}
          >
            <Clock size={18} color={colors.primary} />
            <Text style={[styles.metricVal, { color: colors.text }]}>{workout.durationMinutes} min</Text>
            <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Duration</Text>
          </View>
          <View
            style={[
              styles.metricCard,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
              },
            ]}
          >
            <Flame size={18} color={colors.orange} />
            <Text style={[styles.metricVal, { color: colors.text }]}>{workout.estimatedCalories} kcal</Text>
            <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Burn</Text>
          </View>
          <View
            style={[
              styles.metricCard,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
              },
            ]}
          >
            <Dumbbell size={18} color={colors.cyan} />
            <Text style={[styles.metricVal, { color: colors.text }]}>{workout.exercises.length}</Text>
            <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Exercises</Text>
          </View>
        </View>

        {/* Target Muscles */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeading, { color: colors.text }]}>Target Muscle Groups</Text>
          <View style={styles.musclesRow}>
            {workout.targetMuscles.map((muscle) => (
              <Badge
                key={muscle}
                label={muscle}
                variant="primary"
                icon={<Target size={12} color={colors.primary} />}
              />
            ))}
          </View>
        </View>

        {/* Exercise Sequence List */}
        <View style={styles.section}>
          <View style={styles.exerciseHeaderRow}>
            <Text style={[styles.sectionHeading, { color: colors.text }]}>Routine Exercises</Text>
            <Text style={[styles.exerciseCountSub, { color: colors.textSecondary }]}>
              {workout.exercises.length} total movements
            </Text>
          </View>

          {workout.exercises.map((item, index) => (
            <Card
              key={index}
              style={styles.exerciseCard}
              onPress={() => router.push(`/exercise/${item.exerciseId}`)}
            >
              <View
                style={[
                  styles.exerciseIndexCircle,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text style={[styles.exerciseIndexText, { color: colors.primary }]}>{index + 1}</Text>
              </View>

              <View style={styles.exerciseInfo}>
                <Text style={[styles.exerciseName, { color: colors.text }]}>{item.exercise.name}</Text>
                <View style={styles.exerciseMeta}>
                  <Text style={[styles.exerciseMetaText, { color: colors.textSecondary }]}>
                    {item.targetSets} sets × {item.targetReps} reps
                  </Text>
                  <Text style={[styles.dotSeparator, { color: colors.textMuted }]}>•</Text>
                  <Text style={[styles.exerciseMetaText, { color: colors.textSecondary }]}>
                    {item.restSeconds}s rest
                  </Text>
                </View>
              </View>

              <ChevronRight size={18} color={colors.textSecondary} />
            </Card>
          ))}
        </View>
      </ScrollView>

      {/* Floating Bottom CTA */}
      <View
        style={[
          styles.bottomBar,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            paddingBottom: Spacing.lg + insets.bottom,
          },
        ]}
      >
        <Button
          title="Start This Workout"
          size="lg"
          onPress={handleStartWorkout}
          icon={<Play size={18} color={colors.textOnPrimary} fill={colors.textOnPrimary} />}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: 100,
  },
  description: {
    fontSize: Typography.sizes.body,
    lineHeight: 22,
    marginBottom: Spacing.lg,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  metricCard: {
    flex: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    alignItems: 'center',
    borderWidth: 1,
  },
  metricVal: {
    fontSize: Typography.sizes.subhead,
    fontWeight: Typography.weights.heavy,
    marginTop: 6,
    marginBottom: 2,
  },
  metricLabel: {
    fontSize: Typography.sizes.tiny,
    textTransform: 'uppercase',
  },
  section: {
    marginBottom: Spacing.xl,
  },
  sectionHeading: {
    fontSize: Typography.sizes.title3,
    fontWeight: Typography.weights.heavy,
    marginBottom: Spacing.md,
  },
  musclesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  exerciseHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: Spacing.md,
  },
  exerciseCountSub: {
    fontSize: Typography.sizes.caption,
  },
  exerciseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
    padding: Spacing.md,
  },
  exerciseIndexCircle: {
    width: 32,
    height: 32,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  exerciseIndexText: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.heavy,
  },
  exerciseInfo: {
    flex: 1,
  },
  exerciseName: {
    fontSize: Typography.sizes.subhead,
    fontWeight: Typography.weights.bold,
  },
  exerciseMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  exerciseMetaText: {
    fontSize: Typography.sizes.caption,
  },
  dotSeparator: {
    marginHorizontal: 6,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopWidth: 1,
    padding: Spacing.lg,
  },
  notFoundContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xxl,
  },
  notFoundText: {
    fontSize: Typography.sizes.body,
  },
});
