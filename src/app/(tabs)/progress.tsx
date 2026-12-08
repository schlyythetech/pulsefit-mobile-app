import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AlertCircle,
  Award,
  Calendar,
  Clock,
  Dumbbell,
  Flame,
  Plus,
  Scale,
  Trash2,
  Trophy,
  Zap,
} from 'lucide-react-native';
import { ActivityChart } from '@/components/progress/ActivityChart';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { StatCard } from '@/components/ui/StatCard';
import { BorderRadius, Spacing, Typography } from '@/constants/theme';
import { useAuthStore } from '@/store/authStore';
import { useFitnessStore } from '@/store/fitnessStore';
import { useTheme } from '@/store/themeStore';
import { useWorkoutStore } from '@/store/workoutStore';
import { calculateBMI } from '@/utils/calculations';
import { formatDate, formatVolume, formatWeight } from '@/utils/formatters';

export default function ProgressScreen() {
  const { colors, isDark } = useTheme();
  const user = useAuthStore((s) => s.user);
  const isGuestMode = useAuthStore((s) => s.isGuestMode);
  const sessions = useWorkoutStore((s) => s.sessions);
  const weeklyActivity = useFitnessStore((s) => s.weeklyActivity);
  const weightHistory = useFitnessStore((s) => s.weightHistory);
  const achievements = useFitnessStore((s) => s.achievements);
  const isLoading = useFitnessStore((s) => s.isLoading);
  const isMutating = useFitnessStore((s) => s.isMutating);
  const error = useFitnessStore((s) => s.error);
  const loadFitnessData = useFitnessStore((s) => s.loadFitnessData);
  const logWeight = useFitnessStore((s) => s.logWeight);
  const deleteWeightLog = useFitnessStore((s) => s.deleteWeightLog);

  const [weightModalVisible, setWeightModalVisible] = useState(false);
  const [newWeightInput, setNewWeightInput] = useState('');
  const [weightNote, setWeightNote] = useState('');

  // Aggregated totals (memoized to avoid recomputation on modal state changes)
  const { totalWorkouts, totalMinutes, totalCalories, totalVolume } = useMemo(() => {
    let seconds = 0;
    let calories = 0;
    let volume = 0;
    for (const s of sessions) {
      seconds += s.durationSeconds;
      calories += s.caloriesBurned;
      volume += s.totalVolumeKg;
    }
    return {
      totalWorkouts: sessions.length,
      totalMinutes: Math.round(seconds / 60),
      totalCalories: calories,
      totalVolume: volume,
    };
  }, [sessions]);

  // Latest weight & BMI
  const latestWeight = weightHistory[0]?.weightKg || user?.weightKg || 78.5;
  const targetWeight = user?.targetWeightKg || 80.0;
  const preferredUnit = user?.preferredUnit ?? 'metric';
  const bmiInfo = calculateBMI(latestWeight, user?.heightCm || 175);

  const handleSaveWeight = async () => {
    const val = parseFloat(newWeightInput);
    if (isNaN(val) || val < 30 || val > 300) {
      Alert.alert('Invalid Weight', 'Please enter a realistic weight value between 30 and 300 kg.');
      return;
    }

    const ok = await logWeight(val, weightNote || undefined, user?.id, isGuestMode);
    if (!ok) {
      Alert.alert('Save Failed', useFitnessStore.getState().error ?? 'Could not record weight.');
      return;
    }
    setNewWeightInput('');
    setWeightNote('');
    setWeightModalVisible(false);
    Alert.alert('Logged', 'Your weight entry was successfully recorded!');
  };

  const handleDeleteWeight = (id: string) => {
    Alert.alert('Delete Entry', 'Remove this weight entry?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const ok = await deleteWeightLog(id, user?.id, isGuestMode);
          if (!ok) {
            Alert.alert('Error', useFitnessStore.getState().error ?? 'Could not delete entry.');
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Progress & Analytics</Text>
          <Text style={[styles.headerSub, { color: colors.textSecondary }]}>
            Track your consistency, milestones & gains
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
            <Text style={[styles.errorBannerText, { color: colors.error }]}>{error}</Text>
            <TouchableOpacity
              onPress={() => loadFitnessData(user?.id, sessions, isGuestMode)}
            >
              <Text style={[styles.retryLink, { color: colors.primary }]}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        {isLoading && (
          <View style={styles.inlineLoading}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={[styles.inlineLoadingText, { color: colors.textSecondary }]}>
              Syncing analytics...
            </Text>
          </View>
        )}

        {/* 4-Stat Grid */}
        <View style={styles.statsRow}>
          <StatCard
            label="Workouts"
            value={totalWorkouts}
            icon={<Trophy size={16} color={colors.primary} />}
            accentColor={colors.primary}
            subtitle="Completed"
          />
          <StatCard
            label="Total Time"
            value={totalMinutes}
            unit="min"
            icon={<Clock size={16} color={colors.cyan} />}
            accentColor={colors.cyan}
            subtitle="Active effort"
          />
        </View>

        <View style={styles.statsRow}>
          <StatCard
            label="Calories"
            value={totalCalories.toLocaleString()}
            unit="kcal"
            icon={<Flame size={16} color={colors.orange} />}
            accentColor={colors.orange}
            subtitle="Burned"
          />
          <StatCard
            label="Total Volume"
            value={formatVolume(totalVolume, preferredUnit)}
            icon={<Dumbbell size={16} color={colors.purple} />}
            accentColor={colors.purple}
            subtitle="Iron lifted"
          />
        </View>

        {/* Weekly Activity Bar Chart */}
        <ActivityChart activityData={weeklyActivity} />

        {/* Weight & Body Stats Tracker */}
        <Card style={styles.bodyCard}>
          <View style={styles.bodyHeader}>
            <View style={styles.bodyHeaderTitleRow}>
              <Scale size={20} color={colors.primary} />
              <Text style={[styles.bodyTitle, { color: colors.text }]}>Body Weight & BMI</Text>
            </View>
            <TouchableOpacity
              style={[styles.logWeightBtn, { backgroundColor: colors.primary }]}
              onPress={() => setWeightModalVisible(true)}
            >
              <Plus size={14} color={colors.textOnPrimary} />
              <Text style={[styles.logWeightBtnText, { color: colors.textOnPrimary }]}>Log Weight</Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.weightMetricsRow, { backgroundColor: colors.surfaceElevated }]}>
            <View style={styles.weightCol}>
              <Text style={[styles.metricMuted, { color: colors.textMuted }]}>Current</Text>
              <Text style={[styles.weightValue, { color: colors.text }]}>{formatWeight(latestWeight, preferredUnit)}</Text>
            </View>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <View style={styles.weightCol}>
              <Text style={[styles.metricMuted, { color: colors.textMuted }]}>Target</Text>
              <Text style={[styles.weightValue, { color: colors.text }]}>{formatWeight(targetWeight, preferredUnit)}</Text>
            </View>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <View style={styles.weightCol}>
              <Text style={[styles.metricMuted, { color: colors.textMuted }]}>BMI</Text>
              <View style={styles.bmiRow}>
                <Text style={[styles.weightValue, { color: colors.text }]}>{bmiInfo.bmi}</Text>
                <Badge
                  label={bmiInfo.category}
                  variant="neutral"
                  style={{ backgroundColor: `${bmiInfo.color}20`, borderColor: bmiInfo.color }}
                  textStyle={{ color: bmiInfo.color, fontSize: 10 }}
                />
              </View>
            </View>
          </View>

          {/* Recent Weight Entries */}
          <Text style={[styles.historySub, { color: colors.textSecondary }]}>Recent Log History</Text>
          {weightHistory.length === 0 ? (
            <Text style={[styles.emptyWeightText, { color: colors.textMuted }]}>
              No weight entries yet. Tap "Log Weight" to start tracking.
            </Text>
          ) : (
            weightHistory.slice(0, 5).map((w) => (
              <View key={w.id} style={[styles.weightHistoryRow, { borderBottomColor: colors.border }]}>
                <View style={styles.weightHistoryDate}>
                  <Calendar size={12} color={colors.textMuted} />
                  <Text style={[styles.weightDateText, { color: colors.textSecondary }]}>{formatDate(w.date)}</Text>
                </View>
                <View style={styles.weightRightActions}>
                  <Text style={[styles.weightKgText, { color: colors.primary }]}>{formatWeight(w.weightKg, preferredUnit)}</Text>
                  <TouchableOpacity
                    accessibilityLabel="Delete weight log"
                    onPress={() => handleDeleteWeight(w.id)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Trash2 size={14} color={colors.textMuted} />
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </Card>

        {/* Achievements Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Achievements & Badges</Text>
            <Badge
              label={`${achievements.filter((a) => a.isUnlocked).length}/${achievements.length} Unlocked`}
              variant="primary"
            />
          </View>

          {achievements.map((ach) => {
            const percent = (ach.currentValue / ach.targetValue) * 100;
            return (
              <Card
                key={ach.id}
                style={[
                  styles.achievementCard,
                  ach.isUnlocked && {
                    borderColor: isDark ? 'rgba(204, 255, 0, 0.3)' : 'rgba(132, 204, 22, 0.35)',
                  },
                ]}
              >
                <View style={styles.achievementRow}>
                  <View
                    style={[
                      styles.achIconCircle,
                      {
                        backgroundColor: ach.isUnlocked ? colors.primary : colors.surfaceElevated,
                        borderColor: ach.isUnlocked ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    {ach.isUnlocked ? (
                      <Award size={22} color={colors.textOnPrimary} />
                    ) : (
                      <Zap size={20} color={colors.textMuted} />
                    )}
                  </View>

                  <View style={styles.achContent}>
                    <View style={styles.achTitleRow}>
                      <Text style={[styles.achTitle, { color: colors.text }]}>{ach.title}</Text>
                      {ach.isUnlocked ? (
                        <Badge label="Unlocked" variant="primary" />
                      ) : (
                        <Text style={[styles.achProgressText, { color: colors.textMuted }]}>
                          {ach.currentValue.toLocaleString()} / {ach.targetValue.toLocaleString()}
                        </Text>
                      )}
                    </View>
                    <Text style={[styles.achDesc, { color: colors.textSecondary }]}>{ach.description}</Text>

                    {!ach.isUnlocked && (
                      <ProgressBar
                        progress={percent}
                        height={4}
                        color={colors.primary}
                        style={{ marginTop: 8 }}
                      />
                    )}
                  </View>
                </View>
              </Card>
            );
          })}
        </View>
      </ScrollView>

      {/* Log Weight Modal */}
      <Modal
        visible={weightModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setWeightModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalContent, { backgroundColor: colors.surfaceElevated, borderColor: colors.borderLight }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Log Today's Weight</Text>
            <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
              Stay accountable to your body transformation goal
            </Text>

            <Input
              label="Weight (kg)"
              placeholder="e.g. 78.5"
              keyboardType="decimal-pad"
              value={newWeightInput}
              onChangeText={setNewWeightInput}
            />

            <Input
              label="Optional Note"
              placeholder="e.g. Fasted morning weigh-in"
              value={weightNote}
              onChangeText={setWeightNote}
            />

            <View style={styles.modalBtnRow}>
              <Button
                title="Cancel"
                variant="secondary"
                onPress={() => setWeightModalVisible(false)}
                style={{ flex: 1 }}
              />
              <Button
                title="Save Entry"
                variant="primary"
                loading={isMutating}
                onPress={handleSaveWeight}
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
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  header: {
    marginBottom: Spacing.lg,
  },
  headerTitle: {
    fontSize: Typography.sizes.title1,
    fontWeight: Typography.weights.heavy,
  },
  headerSub: {
    fontSize: Typography.sizes.caption,
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  bodyCard: {
    marginBottom: Spacing.lg,
  },
  bodyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  bodyHeaderTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bodyTitle: {
    fontSize: Typography.sizes.title3,
    fontWeight: Typography.weights.bold,
  },
  logWeightBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: BorderRadius.full,
  },
  logWeightBtnText: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.bold,
  },
  weightMetricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  weightCol: {
    flex: 1,
    alignItems: 'center',
  },
  metricMuted: {
    fontSize: Typography.sizes.tiny,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  weightValue: {
    fontSize: Typography.sizes.title3,
    fontWeight: Typography.weights.heavy,
  },
  bmiRow: {
    alignItems: 'center',
    gap: 4,
  },
  divider: {
    width: 1,
    height: 36,
  },
  historySub: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.semibold,
    marginBottom: Spacing.sm,
  },
  weightHistoryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
  },
  weightHistoryDate: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  weightDateText: {
    fontSize: Typography.sizes.caption,
  },
  weightKgText: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.bold,
  },
  section: {
    marginBottom: Spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: Typography.sizes.title3,
    fontWeight: Typography.weights.heavy,
  },
  achievementCard: {
    marginBottom: Spacing.sm,
    padding: Spacing.md,
  },
  achievementRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    alignItems: 'center',
  },
  achIconCircle: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  achContent: {
    flex: 1,
  },
  achTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  achTitle: {
    fontSize: Typography.sizes.body,
    fontWeight: Typography.weights.bold,
  },
  achProgressText: {
    fontSize: Typography.sizes.tiny,
    fontWeight: Typography.weights.medium,
  },
  achDesc: {
    fontSize: Typography.sizes.caption,
    marginTop: 2,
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
  modalSubtitle: {
    fontSize: Typography.sizes.caption,
    marginBottom: Spacing.lg,
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.md,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginBottom: Spacing.md,
  },
  errorBannerText: {
    flex: 1,
    fontSize: Typography.sizes.caption,
  },
  retryLink: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.bold,
  },
  inlineLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: Spacing.md,
  },
  inlineLoadingText: {
    fontSize: Typography.sizes.caption,
  },
  emptyWeightText: {
    fontSize: Typography.sizes.caption,
    fontStyle: 'italic',
    paddingVertical: Spacing.sm,
  },
  weightRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
});
