import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Dumbbell,
  Lightbulb,
  Repeat,
  Target,
} from 'lucide-react-native';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Header } from '@/components/ui/Header';
import { BorderRadius, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/store/themeStore';
import { useWorkoutStore } from '@/store/workoutStore';

export default function ExerciseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getExerciseById } = useWorkoutStore();
  const { colors, isDark } = useTheme();

  const exercise = getExerciseById(id);

  if (!exercise) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
        <Header title="Exercise Not Found" showBack />
        <View style={styles.notFoundContainer}>
          <Text style={[styles.notFoundText, { color: colors.textSecondary }]}>
            The selected exercise could not be located.
          </Text>
          <Button
            title="Back"
            onPress={() => router.back()}
            style={{ marginTop: Spacing.lg }}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      <Header
        title={exercise.name}
        showBack
        rightAction={
          <Badge difficulty={exercise.difficulty} label={exercise.difficulty} />
        }
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Anatomy & Target Card */}
        <Card style={styles.targetCard}>
          <View style={styles.targetRow}>
            <View
              style={[
                styles.targetIcon,
                {
                  backgroundColor: isDark ? colors.primaryGlow : 'rgba(132, 204, 22, 0.15)',
                  borderColor: isDark ? 'rgba(204, 255, 0, 0.3)' : 'rgba(132, 204, 22, 0.35)',
                },
              ]}
            >
              <Target size={22} color={colors.primary} />
            </View>
            <View style={styles.targetInfo}>
              <Text style={[styles.targetLabel, { color: colors.textMuted }]}>
                Primary Muscle Target
              </Text>
              <Text style={[styles.targetValue, { color: colors.text }]}>
                {exercise.targetMuscle}
              </Text>
            </View>
          </View>

          {exercise.secondaryMuscles && exercise.secondaryMuscles.length > 0 && (
            <View style={[styles.secondaryMusclesRow, { borderTopColor: colors.border }]}>
              <Text style={[styles.secondaryLabel, { color: colors.textSecondary }]}>
                Secondary:
              </Text>
              <View style={styles.pillWrap}>
                {exercise.secondaryMuscles.map((m) => (
                  <Badge key={m} label={m} variant="neutral" style={styles.pillMargin} />
                ))}
              </View>
            </View>
          )}
        </Card>

        {/* Quick Parameters Grid */}
        <View style={styles.paramGrid}>
          <View
            style={[
              styles.paramCard,
              { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
            ]}
          >
            <Dumbbell size={16} color={colors.cyan} />
            <Text style={[styles.paramVal, { color: colors.text }]}>{exercise.equipment}</Text>
            <Text style={[styles.paramLabel, { color: colors.textMuted }]}>Equipment</Text>
          </View>

          <View
            style={[
              styles.paramCard,
              { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
            ]}
          >
            <Repeat size={16} color={colors.primary} />
            <Text style={[styles.paramVal, { color: colors.text }]}>
              {exercise.defaultSets} × {exercise.defaultReps}
            </Text>
            <Text style={[styles.paramLabel, { color: colors.textMuted }]}>Recommended</Text>
          </View>

          <View
            style={[
              styles.paramCard,
              { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
            ]}
          >
            <Clock size={16} color={colors.orange} />
            <Text style={[styles.paramVal, { color: colors.text }]}>{exercise.defaultRestSeconds}s</Text>
            <Text style={[styles.paramLabel, { color: colors.textMuted }]}>Rest Period</Text>
          </View>
        </View>

        {/* Instructions */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Step-by-Step Execution
          </Text>
          {exercise.instructions.map((step, idx) => (
            <View key={idx} style={styles.stepRow}>
              <View
                style={[
                  styles.stepNumberBadge,
                  { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.stepNumberText, { color: colors.primary }]}>{idx + 1}</Text>
              </View>
              <Text style={[styles.stepText, { color: colors.textSecondary }]}>{step}</Text>
            </View>
          ))}
        </View>

        {/* Pro Coaching Tips */}
        {exercise.tips && exercise.tips.length > 0 && (
          <Card
            style={[
              styles.tipsCard,
              {
                backgroundColor: isDark ? '#171B12' : '#F7FEE7',
                borderColor: isDark ? 'rgba(204, 255, 0, 0.3)' : 'rgba(132, 204, 22, 0.4)',
              },
            ]}
          >
            <View style={styles.tipsHeader}>
              <Lightbulb size={18} color={colors.primary} />
              <Text style={[styles.tipsTitle, { color: colors.primary }]}>Coach's Pro Tip</Text>
            </View>
            {exercise.tips.map((tip, idx) => (
              <View key={idx} style={styles.tipItem}>
                <CheckCircle2 size={14} color={colors.primary} style={{ marginTop: 2 }} />
                <Text style={[styles.tipText, { color: colors.text }]}>{tip}</Text>
              </View>
            ))}
          </Card>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  targetCard: {
    marginBottom: Spacing.md,
  },
  targetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.sm,
  },
  targetIcon: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  targetInfo: {
    flex: 1,
  },
  targetLabel: {
    fontSize: Typography.sizes.tiny,
    textTransform: 'uppercase',
  },
  targetValue: {
    fontSize: Typography.sizes.title3,
    fontWeight: Typography.weights.heavy,
  },
  secondaryMusclesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
  },
  secondaryLabel: {
    fontSize: Typography.sizes.caption,
    marginRight: 6,
  },
  pillWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  pillMargin: {
    marginLeft: 4,
  },
  paramGrid: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  paramCard: {
    flex: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    alignItems: 'center',
    borderWidth: 1,
  },
  paramVal: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.heavy,
    textTransform: 'capitalize',
    marginTop: 6,
    marginBottom: 2,
  },
  paramLabel: {
    fontSize: Typography.sizes.tiny,
    textTransform: 'uppercase',
  },
  section: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    fontSize: Typography.sizes.title3,
    fontWeight: Typography.weights.heavy,
    marginBottom: Spacing.md,
  },
  stepRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.md,
    alignItems: 'flex-start',
  },
  stepNumberBadge: {
    width: 28,
    height: 28,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.heavy,
  },
  stepText: {
    flex: 1,
    fontSize: Typography.sizes.body,
    lineHeight: 22,
  },
  tipsCard: {
    marginBottom: Spacing.xl,
  },
  tipsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: Spacing.sm,
  },
  tipsTitle: {
    fontSize: Typography.sizes.subhead,
    fontWeight: Typography.weights.bold,
  },
  tipItem: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
    marginTop: 4,
  },
  tipText: {
    fontSize: Typography.sizes.caption,
    lineHeight: 18,
    flex: 1,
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
