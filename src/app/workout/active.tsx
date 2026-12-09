import React, { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Dumbbell,
  Flame,
  Info,
  Pause,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react-native';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { BorderRadius, Spacing, Typography } from '@/constants/theme';
import { useAuthStore } from '@/store/authStore';
import { useFitnessStore } from '@/store/fitnessStore';
import { useTheme } from '@/store/themeStore';
import { useWorkoutStore } from '@/store/workoutStore';
import { WorkoutSession } from '@/types';
import { formatDuration, formatVolume } from '@/utils/formatters';

export default function ActiveWorkoutScreen() {
  const { colors, isDark } = useTheme();
  const user = useAuthStore((s) => s.user);
  const isGuestMode = useAuthStore((s) => s.isGuestMode);
  const {
    activeWorkout,
    isMutating,
    tickWorkoutTimer,
    pauseWorkout,
    resumeWorkout,
    cancelWorkout,
    finishWorkout,
    nextExercise,
    previousExercise,
    logSet,
    addSet,
    removeSet,
    startRestTimer,
    getExerciseById,
  } = useWorkoutStore();

  const syncWeeklyActivity = useFitnessStore((s) => s.syncWeeklyActivity);

  const [completionModalVisible, setCompletionModalVisible] = useState(false);
  const [completedSession, setCompletedSession] = useState<WorkoutSession | null>(null);
  const [workoutNotes, setWorkoutNotes] = useState('');

  // Active workout timer loop
  useEffect(() => {
    const interval = setInterval(() => {
      tickWorkoutTimer();
    }, 1000);
    return () => clearInterval(interval);
  }, [tickWorkoutTimer]);

  if (!activeWorkout) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>No Active Workout</Text>
          <Text style={[styles.emptySub, { color: colors.textSecondary }]}>Select a routine to begin training</Text>
          <Button
            title="Browse Workouts"
            onPress={() => router.replace('/(tabs)/workouts')}
            style={{ marginTop: Spacing.lg }}
          />
        </View>
      </SafeAreaView>
    );
  }

  const currentExercise = activeWorkout.exercises[activeWorkout.currentExerciseIndex];
  const exerciseDef = currentExercise ? getExerciseById(currentExercise.exerciseId) : null;

  const handleFinishWorkout = async () => {
    Alert.alert(
      'Finish Workout',
      'Are you ready to log this workout and record your gains?',
      [
        { text: 'Keep Training', style: 'cancel' },
        {
          text: 'Finish & Save',
          style: 'default',
          onPress: async () => {
            const session = await finishWorkout(workoutNotes, user?.id, isGuestMode);
            if (session) {
              syncWeeklyActivity(useWorkoutStore.getState().sessions);
              setCompletedSession(session);
              setCompletionModalVisible(true);
            } else {
              const storeError = useWorkoutStore.getState().error;
              Alert.alert(
                'Save Failed',
                storeError || 'Could not save your workout session. Please try again.'
              );
            }
          },
        },
      ]
    );
  };

  const handleCancelWorkout = () => {
    Alert.alert(
      'Discard Workout?',
      'Are you sure you want to quit? This session will not be saved.',
      [
        { text: 'Keep Going', style: 'cancel' },
        {
          text: 'Discard',
          style: 'destructive',
          onPress: () => {
            cancelWorkout();
            router.back();
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
      {/* Top Header Bar */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity
          style={[styles.closeBtn, { backgroundColor: colors.surfaceElevated }]}
          onPress={handleCancelWorkout}
        >
          <X size={20} color={colors.textSecondary} />
        </TouchableOpacity>

        {/* Live Elapsed Duration */}
        <View
          style={[
            styles.timerBadge,
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.border,
            },
          ]}
        >
          <Clock size={14} color={activeWorkout.isPaused ? colors.warning : colors.primary} />
          <Text style={[styles.timerText, { color: colors.text }]}>
            {formatDuration(activeWorkout.durationSeconds)}
          </Text>
        </View>

        {/* Pause / Resume Button */}
        <TouchableOpacity
          style={[styles.pauseBtn, { backgroundColor: colors.primary }]}
          onPress={activeWorkout.isPaused ? resumeWorkout : pauseWorkout}
        >
          {activeWorkout.isPaused ? (
            <Play size={18} color={colors.textOnPrimary} fill={colors.textOnPrimary} />
          ) : (
            <Pause size={18} color={colors.textOnPrimary} fill={colors.textOnPrimary} />
          )}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Workout Title & Exercise Index */}
        <View style={styles.workoutMetaRow}>
          <Text style={[styles.workoutTitle, { color: colors.text }]} numberOfLines={1}>
            {activeWorkout.workoutTitle}
          </Text>
          <Badge
            label={`${activeWorkout.currentExerciseIndex + 1} of ${activeWorkout.exercises.length}`}
            variant="primary"
          />
        </View>

        {/* Current Exercise Card */}
        {currentExercise && (
          <Card style={styles.exerciseCard}>
            <View style={styles.exHeaderRow}>
              <View style={styles.exTitleCol}>
                <Text style={[styles.exName, { color: colors.text }]}>{currentExercise.exerciseName}</Text>
                <Text style={[styles.targetMuscleText, { color: colors.primary }]}>
                  Target: {currentExercise.targetMuscle}
                </Text>
              </View>
              {exerciseDef && (
                <TouchableOpacity
                  style={[styles.guideBtn, { backgroundColor: isDark ? 'rgba(6, 182, 212, 0.15)' : 'rgba(2, 132, 199, 0.12)' }]}
                  onPress={() => router.push(`/exercise/${exerciseDef.id}`)}
                >
                  <Info size={16} color={colors.cyan} />
                  <Text style={[styles.guideBtnText, { color: colors.cyan }]}>Form Guide</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Set Table Header */}
            <View style={[styles.tableHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.colHeader, { width: 44, color: colors.textMuted }]}>SET</Text>
              <Text style={[styles.colHeader, { flex: 1, color: colors.textMuted }]}>WEIGHT (KG)</Text>
              <Text style={[styles.colHeader, { flex: 1, color: colors.textMuted }]}>REPS</Text>
              <Text style={[styles.colHeader, { width: 50, textAlign: 'center', color: colors.textMuted }]}>
                DONE
              </Text>
            </View>

            {/* Set Rows */}
            {currentExercise.sets.map((set, setIdx) => (
              <View
                key={setIdx}
                style={[
                  styles.setRow,
                  set.completed && {
                    backgroundColor: isDark ? 'rgba(204, 255, 0, 0.05)' : 'rgba(132, 204, 22, 0.08)',
                  },
                ]}
              >
                {/* Set number */}
                <View style={[styles.setNumberCircle, { backgroundColor: colors.surfaceElevated }]}>
                  <Text style={[styles.setNumberText, { color: colors.textSecondary }]}>{set.setNumber}</Text>
                </View>

                {/* Weight input */}
                <TextInput
                  style={[
                    styles.inputField,
                    {
                      backgroundColor: colors.surfaceElevated,
                      color: colors.text,
                      borderColor: colors.border,
                    },
                  ]}
                  keyboardType="numeric"
                  value={set.weightKg.toString()}
                  onChangeText={(val) => {
                    const parsed = parseFloat(val) || 0;
                    logSet(
                      activeWorkout.currentExerciseIndex,
                      setIdx,
                      parsed,
                      set.reps,
                      set.completed
                    );
                  }}
                  selectionColor={colors.primary}
                />

                {/* Reps input */}
                <TextInput
                  style={[
                    styles.inputField,
                    {
                      backgroundColor: colors.surfaceElevated,
                      color: colors.text,
                      borderColor: colors.border,
                    },
                  ]}
                  keyboardType="numeric"
                  value={set.reps.toString()}
                  onChangeText={(val) => {
                    const parsed = parseInt(val, 10) || 0;
                    logSet(
                      activeWorkout.currentExerciseIndex,
                      setIdx,
                      set.weightKg,
                      parsed,
                      set.completed
                    );
                  }}
                  selectionColor={colors.primary}
                />

                {/* Complete checkbox / button */}
                <TouchableOpacity
                  style={[
                    styles.completeCheckbox,
                    {
                      backgroundColor: set.completed ? colors.primary : colors.surfaceElevated,
                      borderColor: set.completed ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => {
                    logSet(
                      activeWorkout.currentExerciseIndex,
                      setIdx,
                      set.weightKg,
                      set.reps,
                      !set.completed
                    );
                  }}
                >
                  <Check
                    size={16}
                    color={set.completed ? colors.textOnPrimary : colors.textMuted}
                    strokeWidth={set.completed ? 3 : 2}
                  />
                </TouchableOpacity>

                {/* Remove set button if > 1 set */}
                {currentExercise.sets.length > 1 && (
                  <TouchableOpacity
                    style={styles.deleteSetBtn}
                    onPress={() =>
                      removeSet(activeWorkout.currentExerciseIndex, setIdx)
                    }
                  >
                    <Trash2 size={14} color={colors.error} />
                  </TouchableOpacity>
                )}
              </View>
            ))}

            {/* Add Set Button & Manual Rest Button */}
            <View style={[styles.exerciseActionsRow, { borderTopColor: colors.border }]}>
              <TouchableOpacity
                style={[
                  styles.addSetBtn,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}
                onPress={() => addSet(activeWorkout.currentExerciseIndex)}
              >
                <Plus size={14} color={colors.text} />
                <Text style={[styles.addSetBtnText, { color: colors.text }]}>Add Set</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.startRestBtn}
                onPress={() => startRestTimer(60)}
              >
                <Clock size={14} color={colors.primary} />
                <Text style={[styles.startRestBtnText, { color: colors.primary }]}>Start 60s Rest</Text>
              </TouchableOpacity>
            </View>
          </Card>
        )}

        {/* Exercise Pagination Switchers */}
        <View style={styles.navRow}>
          <Button
            title="Previous"
            variant="secondary"
            size="sm"
            onPress={previousExercise}
            disabled={activeWorkout.currentExerciseIndex === 0}
            icon={<ChevronLeft size={16} color={colors.text} />}
            style={{ flex: 1 }}
          />
          <Button
            title="Next Exercise"
            variant="secondary"
            size="sm"
            onPress={nextExercise}
            disabled={
              activeWorkout.currentExerciseIndex >= activeWorkout.exercises.length - 1
            }
            iconRight={<ChevronRight size={16} color={colors.text} />}
            style={{ flex: 1 }}
          />
        </View>

        {/* Workout Notes */}
        <Card style={styles.notesCard}>
          <Text style={[styles.notesLabel, { color: colors.textSecondary }]}>Workout Notes (Optional)</Text>
          <TextInput
            placeholder="How did this workout feel? Log energy or new weights..."
            placeholderTextColor={colors.textMuted}
            value={workoutNotes}
            onChangeText={setWorkoutNotes}
            multiline
            numberOfLines={2}
            style={[styles.notesInput, { color: colors.text }]}
          />
        </Card>

        {/* Finish Workout Action */}
        <Button
          title="Finish & Log Workout"
          size="lg"
          variant="primary"
          loading={isMutating}
          onPress={handleFinishWorkout}
          icon={<Award size={20} color={colors.textOnPrimary} />}
          style={styles.finishBtn}
        />
      </ScrollView>

      {/* Celebratory Completion Summary Modal */}
      <Modal
        visible={completionModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => {
          setCompletionModalVisible(false);
          router.replace('/(tabs)/history');
        }}
      >
        <View style={styles.celebrationBackdrop}>
          <View
            style={[
              styles.celebrationCard,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.primary,
              },
            ]}
          >
            <View style={[styles.trophyCircle, { backgroundColor: colors.primary }]}>
              <Award size={40} color={colors.textOnPrimary} />
            </View>

            <Text style={[styles.celebrationTitle, { color: colors.text }]}>Workout Crushed! 🔥</Text>
            <Text style={[styles.celebrationSub, { color: colors.textSecondary }]}>
              Fantastic effort. You're one workout closer to your ultimate goal.
            </Text>

            {completedSession && (
              <View style={[styles.summaryStatsRow, { backgroundColor: colors.surfaceCard }]}>
                <View style={styles.summaryStatItem}>
                  <Clock size={16} color={colors.primary} />
                  <Text style={[styles.summaryStatVal, { color: colors.text }]}>
                    {formatDuration(completedSession.durationSeconds)}
                  </Text>
                  <Text style={[styles.summaryStatLabel, { color: colors.textMuted }]}>Time</Text>
                </View>
                <View style={styles.summaryStatItem}>
                  <Flame size={16} color={colors.orange} />
                  <Text style={[styles.summaryStatVal, { color: colors.text }]}>
                    {completedSession.caloriesBurned}
                  </Text>
                  <Text style={[styles.summaryStatLabel, { color: colors.textMuted }]}>Calories</Text>
                </View>
                <View style={styles.summaryStatItem}>
                  <Dumbbell size={16} color={colors.cyan} />
                  <Text style={[styles.summaryStatVal, { color: colors.text }]}>
                    {formatVolume(completedSession.totalVolumeKg)}
                  </Text>
                  <Text style={[styles.summaryStatLabel, { color: colors.textMuted }]}>Volume</Text>
                </View>
              </View>
            )}

            <Button
              title="View In History"
              size="lg"
              variant="primary"
              onPress={() => {
                setCompletionModalVisible(false);
                router.replace('/(tabs)/history');
              }}
              style={{ width: '100%', marginTop: Spacing.lg }}
            />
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  timerText: {
    fontSize: Typography.sizes.body,
    fontWeight: Typography.weights.heavy,
    fontVariant: ['tabular-nums'],
  },
  pauseBtn: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  workoutMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  workoutTitle: {
    fontSize: Typography.sizes.title2,
    fontWeight: Typography.weights.heavy,
    flex: 1,
    marginRight: Spacing.sm,
  },
  exerciseCard: {
    marginBottom: Spacing.md,
    padding: Spacing.md,
  },
  exHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.md,
  },
  exTitleCol: {
    flex: 1,
  },
  exName: {
    fontSize: Typography.sizes.title3,
    fontWeight: Typography.weights.heavy,
  },
  targetMuscleText: {
    fontSize: Typography.sizes.caption,
    marginTop: 2,
    fontWeight: Typography.weights.medium,
  },
  guideBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: BorderRadius.full,
  },
  guideBtnText: {
    fontSize: Typography.sizes.tiny,
    fontWeight: Typography.weights.bold,
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
    paddingBottom: 4,
    borderBottomWidth: 1,
  },
  colHeader: {
    fontSize: Typography.sizes.tiny,
    fontWeight: Typography.weights.bold,
    letterSpacing: 0.5,
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
    borderRadius: BorderRadius.md,
  },
  setNumberCircle: {
    width: 32,
    height: 32,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setNumberText: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.bold,
  },
  inputField: {
    flex: 1,
    borderRadius: BorderRadius.sm,
    fontSize: Typography.sizes.body,
    fontWeight: Typography.weights.bold,
    textAlign: 'center',
    paddingVertical: 6,
    borderWidth: 1,
  },
  completeCheckbox: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteSetBtn: {
    padding: 6,
  },
  exerciseActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.md,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
  },
  addSetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  addSetBtnText: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.bold,
  },
  startRestBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  startRestBtnText: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.bold,
  },
  navRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  notesCard: {
    marginBottom: Spacing.lg,
    padding: Spacing.md,
  },
  notesLabel: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.semibold,
    marginBottom: 6,
  },
  notesInput: {
    fontSize: Typography.sizes.caption,
    lineHeight: 20,
    minHeight: 48,
  },
  finishBtn: {
    marginBottom: Spacing.xl,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xxl,
  },
  emptyTitle: {
    fontSize: Typography.sizes.title2,
    fontWeight: Typography.weights.heavy,
  },
  emptySub: {
    fontSize: Typography.sizes.caption,
    marginTop: 4,
  },
  celebrationBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  celebrationCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  trophyCircle: {
    width: 72,
    height: 72,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  celebrationTitle: {
    fontSize: Typography.sizes.title1,
    fontWeight: Typography.weights.heavy,
    marginBottom: 4,
  },
  celebrationSub: {
    fontSize: Typography.sizes.caption,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: Spacing.lg,
  },
  summaryStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
  },
  summaryStatItem: {
    alignItems: 'center',
    flex: 1,
  },
  summaryStatVal: {
    fontSize: Typography.sizes.subhead,
    fontWeight: Typography.weights.heavy,
    marginTop: 4,
  },
  summaryStatLabel: {
    fontSize: Typography.sizes.tiny,
    textTransform: 'uppercase',
  },
});
