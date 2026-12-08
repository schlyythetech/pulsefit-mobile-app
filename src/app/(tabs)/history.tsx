import React, { useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  Calendar,
  Clock,
  Dumbbell,
  Flame,
  Plus,
  Trophy,
} from 'lucide-react-native';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { BorderRadius, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/store/themeStore';
import { useWorkoutStore } from '@/store/workoutStore';
import { WorkoutSession } from '@/types';
import { formatDate, formatDuration, formatVolume } from '@/utils/formatters';

export default function HistoryScreen() {
  const { colors } = useTheme();
  const { sessions } = useWorkoutStore();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const renderSessionItem = ({ item }: { item: WorkoutSession }) => {
    const isExpanded = expandedId === item.id;
    const hasPR = item.exercises.some((e) => e.sets.some((s) => s.isPersonalRecord));

    return (
      <Card style={styles.card} onPress={() => toggleExpand(item.id)}>
        {/* Header row */}
        <View style={styles.headerRow}>
          <View style={styles.titleCol}>
            <Text style={[styles.title, { color: colors.text }]}>{item.workoutTitle}</Text>
            <View style={styles.dateRow}>
              <Calendar size={12} color={colors.textMuted} />
              <Text style={[styles.dateText, { color: colors.textMuted }]}>{formatDate(item.completedAt)}</Text>
            </View>
          </View>
          {hasPR && (
            <Badge
              label="PR Hit"
              variant="primary"
              icon={<Trophy size={10} color={colors.primary} />}
            />
          )}
        </View>

        {/* Quick metrics bar */}
        <View
          style={[
            styles.metricsBar,
            {
              borderTopColor: colors.border,
              borderBottomColor: colors.border,
            },
          ]}
        >
          <View style={styles.metricItem}>
            <Clock size={14} color={colors.primary} />
            <Text style={[styles.metricText, { color: colors.textSecondary }]}>
              {formatDuration(item.durationSeconds)}
            </Text>
          </View>
          <View style={styles.metricItem}>
            <Flame size={14} color={colors.orange} />
            <Text style={[styles.metricText, { color: colors.textSecondary }]}>{item.caloriesBurned} kcal</Text>
          </View>
          {item.totalVolumeKg > 0 && (
            <View style={styles.metricItem}>
              <Dumbbell size={14} color={colors.cyan} />
              <Text style={[styles.metricText, { color: colors.textSecondary }]}>{formatVolume(item.totalVolumeKg)}</Text>
            </View>
          )}
        </View>

        {/* Notes if present */}
        {item.notes && <Text style={[styles.notesText, { color: colors.primary }]}>"{item.notes}"</Text>}

        {/* Exercises Breakdown */}
        <View style={styles.exerciseSummary}>
          <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
            {item.exercises.length} Exercises Performed
          </Text>

          {item.exercises.map((ex, idx) => (
            <View key={idx} style={styles.exerciseItem}>
              <View style={styles.exNameRow}>
                <Text style={[styles.exName, { color: colors.text }]}>{ex.exerciseName}</Text>
                <Text style={[styles.setCountText, { color: colors.textMuted }]}>
                  {ex.sets.filter((s) => s.completed).length} completed sets
                </Text>
              </View>

              {/* If expanded, show individual sets with weights & reps */}
              {isExpanded && (
                <View style={[styles.expandedSets, { backgroundColor: colors.surfaceElevated }]}>
                  {ex.sets.map((s, sIdx) => (
                    <View key={sIdx} style={styles.setRow}>
                      <Text style={[styles.setNumber, { color: colors.textMuted }]}>Set {s.setNumber}</Text>
                      <Text style={[styles.setDetails, { color: colors.text }]}>
                        {s.weightKg > 0 ? `${s.weightKg} kg × ` : ''}
                        {s.reps} reps
                      </Text>
                      {s.isPersonalRecord && (
                        <Badge label="PB" variant="primary" style={{ height: 20 }} />
                      )}
                    </View>
                  ))}
                </View>
              )}
            </View>
          ))}
        </View>

        <TouchableOpacity
          style={styles.expandToggle}
          onPress={() => toggleExpand(item.id)}
        >
          <Text style={[styles.expandToggleText, { color: colors.primary }]}>
            {isExpanded ? 'Hide Details' : 'View Full Sets'}
          </Text>
        </TouchableOpacity>
      </Card>
    );
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      {/* Screen Title */}
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Workout Log</Text>
        <Text style={[styles.headerSub, { color: colors.textSecondary }]}>
          {sessions.length} total sessions recorded
        </Text>
      </View>

      <FlatList
        data={sessions}
        keyExtractor={(item) => item.id}
        renderItem={renderSessionItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Dumbbell size={40} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>No workouts recorded yet</Text>
            <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
              Start a workout routine today and watch your history grow!
            </Text>
            <Button
              title="Explore Workouts"
              onPress={() => router.push('/(tabs)/workouts')}
              icon={<Plus size={16} color={colors.textOnPrimary} />}
              style={{ marginTop: Spacing.lg }}
            />
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.md,
  },
  headerTitle: {
    fontSize: Typography.sizes.title1,
    fontWeight: Typography.weights.heavy,
  },
  headerSub: {
    fontSize: Typography.sizes.caption,
    marginTop: 2,
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  card: {
    marginBottom: Spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.sm,
  },
  titleCol: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  title: {
    fontSize: Typography.sizes.title3,
    fontWeight: Typography.weights.bold,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  dateText: {
    fontSize: Typography.sizes.caption,
  },
  metricsBar: {
    flexDirection: 'row',
    gap: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    marginBottom: Spacing.sm,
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
  notesText: {
    fontSize: Typography.sizes.caption,
    fontStyle: 'italic',
    marginBottom: Spacing.sm,
  },
  exerciseSummary: {
    marginTop: 4,
  },
  summaryLabel: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.semibold,
    marginBottom: 6,
  },
  exerciseItem: {
    paddingVertical: 4,
  },
  exNameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  exName: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.medium,
  },
  setCountText: {
    fontSize: Typography.sizes.tiny,
  },
  expandedSets: {
    borderRadius: BorderRadius.sm,
    padding: Spacing.sm,
    marginTop: 4,
  },
  setRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 3,
  },
  setNumber: {
    fontSize: Typography.sizes.tiny,
  },
  setDetails: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.semibold,
  },
  expandToggle: {
    alignItems: 'center',
    paddingTop: Spacing.sm,
    marginTop: Spacing.xs,
  },
  expandToggleText: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.semibold,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: Spacing.xl,
  },
  emptyTitle: {
    fontSize: Typography.sizes.title3,
    fontWeight: Typography.weights.bold,
    marginTop: Spacing.md,
  },
  emptySub: {
    fontSize: Typography.sizes.caption,
    textAlign: 'center',
    marginTop: 4,
  },
});
