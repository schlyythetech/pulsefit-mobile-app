import React, { memo, useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import { BorderRadius, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/store/themeStore';
import { DailyActivity } from '@/types';

interface ActivityChartProps {
  activityData: DailyActivity[];
}

export const ActivityChart: React.FC<ActivityChartProps> = memo(({ activityData }) => {
  const { colors, isDark } = useTheme();
  const [metric, setMetric] = useState<'duration' | 'calories'>('duration');

  const { maxDuration, maxCalories, totalMinutes, totalCalories } = useMemo(() => {
    let maxDur = 60;
    let maxCal = 500;
    let sumMin = 0;
    let sumCal = 0;
    for (const d of activityData) {
      if (d.durationMinutes > maxDur) maxDur = d.durationMinutes;
      if (d.caloriesBurned > maxCal) maxCal = d.caloriesBurned;
      sumMin += d.durationMinutes;
      sumCal += d.caloriesBurned;
    }
    return {
      maxDuration: maxDur,
      maxCalories: maxCal,
      totalMinutes: sumMin,
      totalCalories: sumCal,
    };
  }, [activityData]);

  return (
    <Card style={styles.card}>
      {/* Header with metric toggles */}
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.title, { color: colors.text }]}>Weekly Activity</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {metric === 'duration' ? `${totalMinutes} active mins` : `${totalCalories} kcal burned`}
          </Text>
        </View>

        <View
          style={[
            styles.toggleRow,
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.border,
            },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.toggleBtn,
              metric === 'duration' && { backgroundColor: colors.primary },
            ]}
            onPress={() => setMetric('duration')}
          >
            <Text
              style={[
                styles.toggleText,
                {
                  color: metric === 'duration' ? colors.textOnPrimary : colors.textSecondary,
                },
              ]}
            >
              Time
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.toggleBtn,
              metric === 'calories' && { backgroundColor: colors.primary },
            ]}
            onPress={() => setMetric('calories')}
          >
            <Text
              style={[
                styles.toggleText,
                {
                  color: metric === 'calories' ? colors.textOnPrimary : colors.textSecondary,
                },
              ]}
            >
              Kcal
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Bar Chart Visualization */}
      <View style={styles.chartContainer}>
        {activityData.map((item, index) => {
          const value = metric === 'duration' ? item.durationMinutes : item.caloriesBurned;
          const maxValue = metric === 'duration' ? maxDuration : maxCalories;
          const heightPercent = maxValue > 0 ? (value / maxValue) * 100 : 0;
          const isToday = index === activityData.length - 1;

          return (
            <View key={index} style={styles.barColumn}>
              <View
                style={[
                  styles.barTrack,
                  {
                    backgroundColor: isDark
                      ? 'rgba(255, 255, 255, 0.05)'
                      : 'rgba(0, 0, 0, 0.06)',
                  },
                ]}
              >
                <View
                  style={[
                    styles.barFill,
                    {
                      height: `${Math.max(6, heightPercent)}%`,
                      backgroundColor:
                        value > 0
                          ? isToday
                            ? colors.primary
                            : colors.secondary
                          : colors.border,
                    },
                  ]}
                />
              </View>
              <Text
                style={[
                  styles.barLabel,
                  {
                    color: isToday ? colors.primary : colors.textMuted,
                    fontWeight: isToday ? Typography.weights.bold : Typography.weights.medium,
                  },
                ]}
              >
                {item.dayOfWeek}
              </Text>
              <Text style={[styles.barValue, { color: colors.textSecondary }]}>
                {value > 0 ? value : '-'}
              </Text>
            </View>
          );
        })}
      </View>
    </Card>
  );
});

ActivityChart.displayName = 'ActivityChart';

const styles = StyleSheet.create({
  card: {
    marginBottom: Spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  title: {
    fontSize: Typography.sizes.title3,
    fontWeight: Typography.weights.heavy,
  },
  subtitle: {
    fontSize: Typography.sizes.caption,
    marginTop: 2,
  },
  toggleRow: {
    flexDirection: 'row',
    borderRadius: BorderRadius.full,
    padding: 3,
    borderWidth: 1,
  },
  toggleBtn: {
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: BorderRadius.full,
  },
  toggleText: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.semibold,
  },
  chartContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 140,
    paddingTop: Spacing.md,
  },
  barColumn: {
    alignItems: 'center',
    flex: 1,
    height: '100%',
    justifyContent: 'flex-end',
  },
  barTrack: {
    width: 14,
    height: 90,
    borderRadius: 7,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: 7,
  },
  barLabel: {
    fontSize: Typography.sizes.tiny,
    marginTop: 6,
  },
  barValue: {
    fontSize: 9,
    marginTop: 2,
  },
});
