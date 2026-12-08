import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Check, Flame } from 'lucide-react-native';
import { Card } from '@/components/ui/Card';
import { BorderRadius, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/store/themeStore';
import { DailyActivity } from '@/types';

interface WeeklyStreakCardProps {
  streakDays: number;
  weeklyActivity: DailyActivity[];
}

export const WeeklyStreakCard: React.FC<WeeklyStreakCardProps> = memo(({
  streakDays,
  weeklyActivity,
}) => {
  const { colors, isDark } = useTheme();

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <View style={styles.streakInfo}>
          <View
            style={[
              styles.flameCircle,
              {
                backgroundColor: colors.primaryGlow,
                borderColor: isDark ? 'rgba(204, 255, 0, 0.3)' : 'rgba(132, 204, 22, 0.35)',
              },
            ]}
          >
            <Flame size={20} color={colors.primary} />
          </View>
          <View>
            <Text style={[styles.streakCount, { color: colors.text }]}>{streakDays} Day Streak</Text>
            <Text style={[styles.streakSub, { color: colors.textSecondary }]}>
              You're crushing your weekly targets!
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.daysRow}>
        {weeklyActivity.map((day, index) => {
          const isCompleted = day.workoutsCompleted > 0;
          return (
            <View key={index} style={styles.dayCol}>
              <View
                style={[
                  styles.dayBubble,
                  {
                    backgroundColor: isCompleted ? colors.primary : colors.surfaceElevated,
                    borderColor: isCompleted ? colors.primary : colors.border,
                  },
                ]}
              >
                {isCompleted ? (
                  <Check size={14} color={colors.textOnPrimary} strokeWidth={3} />
                ) : (
                  <View style={[styles.emptyDot, { backgroundColor: colors.textMuted }]} />
                )}
              </View>
              <Text
                style={[
                  styles.dayLabel,
                  {
                    color: isCompleted ? colors.primary : colors.textMuted,
                    fontWeight: isCompleted ? Typography.weights.bold : Typography.weights.medium,
                  },
                ]}
              >
                {day.dayOfWeek}
              </Text>
            </View>
          );
        })}
      </View>
    </Card>
  );
});

WeeklyStreakCard.displayName = 'WeeklyStreakCard';

const styles = StyleSheet.create({
  card: {
    marginBottom: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  streakInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  flameCircle: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  streakCount: {
    fontSize: Typography.sizes.title3,
    fontWeight: Typography.weights.heavy,
  },
  streakSub: {
    fontSize: Typography.sizes.caption,
    marginTop: 2,
  },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: Spacing.xs,
  },
  dayCol: {
    alignItems: 'center',
    gap: 6,
  },
  dayBubble: {
    width: 34,
    height: 34,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dayLabel: {
    fontSize: Typography.sizes.tiny,
  },
});
