import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  AlertCircle,
  Calendar,
  Clock,
  Dumbbell,
  Edit3,
  Flame,
  Plus,
  Trash2,
  Trophy,
} from 'lucide-react-native';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { BorderRadius, Spacing, Typography } from '@/constants/theme';
import { useAuthStore } from '@/store/authStore';
import { useFitnessStore } from '@/store/fitnessStore';
import { useTheme } from '@/store/themeStore';
import { useWorkoutStore } from '@/store/workoutStore';
import { WorkoutSession } from '@/types';
import { formatDate, formatDuration, formatVolume, formatWeight } from '@/utils/formatters';

export default function HistoryScreen() {
  const { colors } = useTheme();
  const user = useAuthStore((s) => s.user);
  const isGuestMode = useAuthStore((s) => s.isGuestMode);
  const preferredUnit = user?.preferredUnit ?? 'metric';
  const sessions = useWorkoutStore((s) => s.sessions);
  const isLoading = useWorkoutStore((s) => s.isLoading);
  const isMutating = useWorkoutStore((s) => s.isMutating);
  const error = useWorkoutStore((s) => s.error);
  const loadStore = useWorkoutStore((s) => s.loadStore);
  const updateSessionNotes = useWorkoutStore((s) => s.updateSessionNotes);
  const deleteSession = useWorkoutStore((s) => s.deleteSession);
  const syncWeeklyActivity = useFitnessStore((s) => s.syncWeeklyActivity);

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [editingSession, setEditingSession] = useState<WorkoutSession | null>(null);
  const [notesDraft, setNotesDraft] = useState('');

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadStore(user?.id, isGuestMode);
    syncWeeklyActivity(useWorkoutStore.getState().sessions);
    setRefreshing(false);
  };

  const openEditNotes = (session: WorkoutSession) => {
    setEditingSession(session);
    setNotesDraft(session.notes ?? '');
  };

  const handleSaveNotes = async () => {
    if (!editingSession) return;
    const ok = await updateSessionNotes(editingSession.id, notesDraft, user?.id, isGuestMode);
    if (ok) {
      setEditingSession(null);
      setNotesDraft('');
    } else {
      Alert.alert('Update Failed', useWorkoutStore.getState().error ?? 'Could not update notes.');
    }
  };

  const handleDeleteSession = (session: WorkoutSession) => {
    Alert.alert(
      'Delete Workout Log',
      `Are you sure you want to delete "${session.workoutTitle}"? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const ok = await deleteSession(session.id, user?.id, isGuestMode);
            if (ok) {
              syncWeeklyActivity(useWorkoutStore.getState().sessions);
            } else {
              Alert.alert(
                'Delete Failed',
                useWorkoutStore.getState().error ?? 'Could not delete session.'
              );
            }
          },
        },
      ]
    );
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
              <Text style={[styles.dateText, { color: colors.textMuted }]}>
                {formatDate(item.completedAt)}
              </Text>
            </View>
          </View>
          <View style={styles.headerActions}>
            {hasPR && (
              <Badge
                label="PR Hit"
                variant="primary"
                icon={<Trophy size={10} color={colors.primary} />}
              />
            )}
            <TouchableOpacity
              accessibilityLabel="Edit workout notes"
              style={[styles.iconActionBtn, { backgroundColor: colors.surfaceElevated }]}
              onPress={() => openEditNotes(item)}
            >
              <Edit3 size={14} color={colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityLabel="Delete workout session"
              style={[styles.iconActionBtn, { backgroundColor: colors.surfaceElevated }]}
              onPress={() => handleDeleteSession(item)}
            >
              <Trash2 size={14} color={colors.error} />
            </TouchableOpacity>
          </View>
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
            <Text style={[styles.metricText, { color: colors.textSecondary }]}>
              {item.caloriesBurned} kcal
            </Text>
          </View>
          {item.totalVolumeKg > 0 && (
            <View style={styles.metricItem}>
              <Dumbbell size={14} color={colors.cyan} />
              <Text style={[styles.metricText, { color: colors.textSecondary }]}>
                {formatVolume(item.totalVolumeKg, preferredUnit)}
              </Text>
            </View>
          )}
        </View>

        {/* Notes if present */}
        {Boolean(item.notes) && (
          <Text style={[styles.notesText, { color: colors.primary }]}>"{item.notes}"</Text>
        )}

        {/* Exercises Breakdown */}
        <View style={styles.exerciseSummary}>
          <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
            {item.exercises.length} Exercises Performed
          </Text>

          {item.exercises.map((ex, idx) => (
            <View key={`${item.id}_ex_${idx}`} style={styles.exerciseItem}>
              <View style={styles.exNameRow}>
                <Text style={[styles.exName, { color: colors.text }]}>{ex.exerciseName}</Text>
                <Text style={[styles.setCountText, { color: colors.textMuted }]}>
                  {ex.sets.filter((s) => s.completed).length} completed sets
                </Text>
              </View>

              {isExpanded && (
                <View style={[styles.expandedSets, { backgroundColor: colors.surfaceElevated }]}>
                  {ex.sets.map((s, sIdx) => (
                    <View key={`${item.id}_set_${sIdx}`} style={styles.setRow}>
                      <Text style={[styles.setNumber, { color: colors.textMuted }]}>
                        Set {s.setNumber}
                      </Text>
                      <Text style={[styles.setDetails, { color: colors.text }]}>
                        {s.weightKg > 0 ? `${formatWeight(s.weightKg, preferredUnit)} × ` : ''}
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

        <TouchableOpacity style={styles.expandToggle} onPress={() => toggleExpand(item.id)}>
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

      {Boolean(error) && (
        <View
          style={[
            styles.errorBanner,
            { backgroundColor: 'rgba(239, 68, 68, 0.12)', borderColor: colors.error },
          ]}
        >
          <AlertCircle size={16} color={colors.error} />
          <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>
          <TouchableOpacity onPress={handleRefresh}>
            <Text style={[styles.retryText, { color: colors.primary }]}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}

      {isLoading && sessions.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
            Loading your workout history...
          </Text>
        </View>
      ) : (
        <FlatList
          data={sessions}
          keyExtractor={(item) => item.id}
          renderItem={renderSessionItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={5}
          removeClippedSubviews
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Dumbbell size={40} color={colors.textMuted} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                No workouts recorded yet
              </Text>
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
      )}

      {/* Edit Session Notes Modal */}
      <Modal
        visible={Boolean(editingSession)}
        transparent
        animationType="slide"
        onRequestClose={() => setEditingSession(null)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalContent,
              { backgroundColor: colors.surfaceElevated, borderColor: colors.borderLight },
            ]}
          >
            <Text style={[styles.modalTitle, { color: colors.text }]}>Edit Workout Notes</Text>
            <Text style={[styles.modalSub, { color: colors.textSecondary }]}>
              {editingSession?.workoutTitle}
            </Text>

            <Input
              label="Session Notes"
              placeholder="How did the session feel?"
              value={notesDraft}
              onChangeText={setNotesDraft}
              multiline
              numberOfLines={3}
            />

            <View style={styles.modalBtnRow}>
              <Button
                title="Cancel"
                variant="secondary"
                onPress={() => setEditingSession(null)}
                style={{ flex: 1 }}
              />
              <Button
                title="Save Notes"
                variant="primary"
                loading={isMutating}
                onPress={handleSaveNotes}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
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
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
    padding: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  errorText: {
    flex: 1,
    fontSize: Typography.sizes.caption,
  },
  retryText: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.bold,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  loadingText: {
    fontSize: Typography.sizes.caption,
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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconActionBtn: {
    width: 30,
    height: 30,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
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
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  modalContent: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    borderWidth: 1,
  },
  modalTitle: {
    fontSize: Typography.sizes.title2,
    fontWeight: Typography.weights.heavy,
    marginBottom: 4,
  },
  modalSub: {
    fontSize: Typography.sizes.caption,
    marginBottom: Spacing.lg,
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.md,
  },
});
