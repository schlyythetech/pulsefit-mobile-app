import React from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Activity,
  ArrowRight,
  Clock,
  Dumbbell,
  Flame,
  Play,
  Zap,
} from 'lucide-react-native';
import { DailyRecommendationCard } from '@/components/dashboard/DailyRecommendationCard';
import { WeeklyStreakCard } from '@/components/dashboard/WeeklyStreakCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';
import { WorkoutCard } from '@/components/workouts/WorkoutCard';
import { BorderRadius, Spacing, Typography } from '@/constants/theme';
import { useAuthStore } from '@/store/authStore';
import { useFitnessStore } from '@/store/fitnessStore';
import { useTheme } from '@/store/themeStore';
import { useWorkoutStore } from '@/store/workoutStore';
import { calculateStreak } from '@/utils/calculations';
import { formatRelativeTime } from '@/utils/formatters';

export default function HomeScreen() {
  const { colors, isDark } = useTheme();
  const user = useAuthStore((s) => s.user);
  const isGuestMode = useAuthStore((s) => s.isGuestMode);
  const workouts = useWorkoutStore((s) => s.workouts);
  const sessions = useWorkoutStore((s) => s.sessions);
  const activeWorkoutTitle = useWorkoutStore((s) => s.activeWorkout?.workoutTitle ?? null);
  const startWorkout = useWorkoutStore((s) => s.startWorkout);
  const loadStore = useWorkoutStore((s) => s.loadStore);
  const weeklyActivity = useFitnessStore((s) => s.weeklyActivity);
  const loadFitnessData = useFitnessStore((s) => s.loadFitnessData);
  const [refreshing, setRefreshing] = React.useState(false);

  const streak = calculateStreak(sessions);
  const recommendedWorkout = workouts[0] || null;

  // Calculate weekly stats
  const weeklyMinutes = weeklyActivity.reduce((acc, curr) => acc + curr.durationMinutes, 0);
  const weeklyCalories = weeklyActivity.reduce((acc, curr) => acc + curr.caloriesBurned, 0);
  const weeklyWorkouts = weeklyActivity.reduce((acc, curr) => acc + curr.workoutsCompleted, 0);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const getFormattedDate = () => {
    return new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    });
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadStore(user?.id, isGuestMode);
    await loadFitnessData(user?.id, useWorkoutStore.getState().sessions, isGuestMode);
    setRefreshing(false);
  };

  const handleQuickStart = () => {
    if (recommendedWorkout) {
      startWorkout(recommendedWorkout);
      router.push('/workout/active');
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >
        {/* Top Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.dateText, { color: colors.textSecondary }]}>{getFormattedDate()}</Text>
            <Text style={[styles.greetingText, { color: colors.text }]}>
              {getGreeting()}, {user?.name?.split(' ')[0] || 'Athlete'} 👋
            </Text>
          </View>
          <TouchableOpacity
            style={[
              styles.avatarButton,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.borderLight,
              },
            ]}
            onPress={() => router.push('/(tabs)/profile')}
          >
            <Text style={[styles.avatarInitial, { color: colors.primary }]}>
              {user?.name ? user.name[0].toUpperCase() : 'A'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Goal Indicator Pill */}
        <View style={styles.goalPillRow}>
          <Badge
            label={`Goal: ${user?.fitnessGoal ? user.fitnessGoal.replace('_', ' ') : 'Muscle Gain'}`}
            variant="primary"
            icon={<Zap size={12} color={colors.primary} />}
          />
          <Badge
            label={`${user?.experienceLevel || 'Intermediate'}`}
            variant="neutral"
          />
        </View>

        {/* Active Workout Resumption Banner if in progress */}
        {activeWorkoutTitle && (
          <Card
            highlighted
            onPress={() => router.push('/workout/active')}
            style={[
              styles.activeBanner,
              {
                backgroundColor: isDark ? '#1E2310' : 'rgba(132, 204, 22, 0.12)',
                borderColor: colors.primary,
              },
            ]}
          >
            <View style={styles.activeBannerLeft}>
              <View style={[styles.pulsingDot, { backgroundColor: colors.primary }]} />
              <View>
                <Text style={[styles.activeBannerTitle, { color: colors.primary }]}>
                  Workout in Progress
                </Text>
                <Text style={[styles.activeBannerSub, { color: colors.text }]}>
                  {activeWorkoutTitle}
                </Text>
              </View>
            </View>
            <Button
              title="Resume"
              size="sm"
              onPress={() => router.push('/workout/active')}
              icon={<Play size={12} color={colors.textOnPrimary} fill={colors.textOnPrimary} />}
            />
          </Card>
        )}

        {/* Weekly Streak Card */}
        <WeeklyStreakCard streakDays={streak} weeklyActivity={weeklyActivity} />

        {/* Quick Stats Grid */}
        <View style={styles.statsGrid}>
          <StatCard
            label="Calories"
            value={weeklyCalories}
            unit="kcal"
            icon={<Flame size={18} color={colors.orange} />}
            accentColor={colors.orange}
            subtitle="This week"
          />
          <StatCard
            label="Duration"
            value={weeklyMinutes}
            unit="mins"
            icon={<Clock size={18} color={colors.primary} />}
            accentColor={colors.primary}
            subtitle={`${weeklyWorkouts} sessions`}
          />
        </View>

        {/* Quick Start Action Bar */}
        <View
          style={[
            styles.quickStartCard,
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.border,
            },
          ]}
        >
          <View style={styles.quickStartLeft}>
            <Text style={[styles.quickStartTitle, { color: colors.text }]}>Ready to sweat?</Text>
            <Text style={[styles.quickStartSub, { color: colors.textSecondary }]}>
              Jump right into your routine
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.quickStartButton, { backgroundColor: colors.primary }]}
            onPress={handleQuickStart}
          >
            <Play size={18} color={colors.textOnPrimary} fill={colors.textOnPrimary} />
            <Text style={[styles.quickStartButtonText, { color: colors.textOnPrimary }]}>
              Quick Start
            </Text>
          </TouchableOpacity>
        </View>

        {/* Today's Recommendation */}
        {recommendedWorkout && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Recommended For You</Text>
            </View>
            <DailyRecommendationCard workout={recommendedWorkout} />
          </View>
        )}

        {/* Explore More Workouts */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Popular Workouts</Text>
            <TouchableOpacity
              style={styles.seeAllBtn}
              onPress={() => router.push('/(tabs)/workouts')}
            >
              <Text style={[styles.seeAllText, { color: colors.primary }]}>View All</Text>
              <ArrowRight size={14} color={colors.primary} />
            </TouchableOpacity>
          </View>

          {workouts.slice(1, 3).map((w) => (
            <WorkoutCard key={w.id} workout={w} />
          ))}
        </View>

        {/* Recent Workout Activity */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Recent Activity</Text>
            <TouchableOpacity
              style={styles.seeAllBtn}
              onPress={() => router.push('/(tabs)/history')}
            >
              <Text style={[styles.seeAllText, { color: colors.primary }]}>History</Text>
              <ArrowRight size={14} color={colors.primary} />
            </TouchableOpacity>
          </View>

          {sessions.length > 0 ? (
            sessions.slice(0, 2).map((session) => (
              <Card key={session.id} style={styles.sessionCard}>
                <View style={styles.sessionHeader}>
                  <View style={styles.sessionTitleRow}>
                    <Dumbbell size={16} color={colors.primary} />
                    <Text style={[styles.sessionTitle, { color: colors.text }]}>
                      {session.workoutTitle}
                    </Text>
                  </View>
                  <Text style={[styles.sessionTime, { color: colors.textMuted }]}>
                    {formatRelativeTime(session.completedAt)}
                  </Text>
                </View>

                <View style={styles.sessionMeta}>
                  <Text style={[styles.sessionMetaText, { color: colors.textSecondary }]}>
                    ⏱️ {Math.round(session.durationSeconds / 60)} min
                  </Text>
                  <Text style={[styles.sessionMetaText, { color: colors.textSecondary }]}>
                    🔥 {session.caloriesBurned} kcal
                  </Text>
                  <Text style={[styles.sessionMetaText, { color: colors.textSecondary }]}>
                    ⚡ {session.exercises.length} exercises
                  </Text>
                </View>
              </Card>
            ))
          ) : (
            <Card style={styles.emptySessionCard}>
              <Activity size={24} color={colors.textMuted} />
              <Text style={[styles.emptySessionText, { color: colors.textSecondary }]}>
                No workouts logged yet
              </Text>
              <Button
                title="Log Your First Workout"
                size="sm"
                onPress={() => router.push('/(tabs)/workouts')}
                style={{ marginTop: Spacing.sm }}
              />
            </Card>
          )}
        </View>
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  dateText: {
    fontSize: Typography.sizes.caption,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    fontWeight: Typography.weights.semibold,
  },
  greetingText: {
    fontSize: Typography.sizes.title1,
    fontWeight: Typography.weights.heavy,
    marginTop: 2,
  },
  avatarButton: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.full,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontSize: Typography.sizes.title3,
    fontWeight: Typography.weights.bold,
  },
  goalPillRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  activeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  activeBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  pulsingDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  activeBannerTitle: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.bold,
    textTransform: 'uppercase',
  },
  activeBannerSub: {
    fontSize: Typography.sizes.subhead,
    fontWeight: Typography.weights.semibold,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  quickStartCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    marginBottom: Spacing.lg,
  },
  quickStartLeft: {
    flex: 1,
  },
  quickStartTitle: {
    fontSize: Typography.sizes.subhead,
    fontWeight: Typography.weights.bold,
  },
  quickStartSub: {
    fontSize: Typography.sizes.caption,
    marginTop: 2,
  },
  quickStartButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: BorderRadius.md,
  },
  quickStartButtonText: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.heavy,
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
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  seeAllText: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.semibold,
  },
  sessionCard: {
    marginBottom: Spacing.sm,
    padding: Spacing.md,
  },
  sessionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  sessionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  sessionTitle: {
    fontSize: Typography.sizes.subhead,
    fontWeight: Typography.weights.bold,
  },
  sessionTime: {
    fontSize: Typography.sizes.tiny,
  },
  sessionMeta: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  sessionMetaText: {
    fontSize: Typography.sizes.caption,
  },
  emptySessionCard: {
    alignItems: 'center',
    padding: Spacing.xl,
  },
  emptySessionText: {
    fontSize: Typography.sizes.subhead,
    marginTop: Spacing.sm,
  },
});
