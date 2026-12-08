import React, { memo, useCallback } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight, Dumbbell, Repeat, Target } from 'lucide-react-native';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/store/themeStore';
import { Exercise } from '@/types';

interface ExerciseCardProps {
  exercise: Exercise;
}

export const ExerciseCard: React.FC<ExerciseCardProps> = memo(({ exercise }) => {
  const { colors } = useTheme();

  const handlePress = useCallback(() => {
    router.push(`/exercise/${exercise.id}`);
  }, [exercise.id]);

  return (
    <Card onPress={handlePress} style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.nameCol}>
          <Text style={[styles.name, { color: colors.text }]}>{exercise.name}</Text>
          <View style={styles.targetRow}>
            <Target size={12} color={colors.primary} />
            <Text style={[styles.targetText, { color: colors.textSecondary }]}>
              {exercise.targetMuscle}
            </Text>
          </View>
        </View>
        <ChevronRight size={18} color={colors.textSecondary} />
      </View>

      <View style={styles.badgesRow}>
        <Badge difficulty={exercise.difficulty} label={exercise.difficulty} />
        <Badge
          label={exercise.equipment}
          variant="neutral"
          icon={<Dumbbell size={10} color={colors.textSecondary} />}
          style={styles.badgeMargin}
        />
        <Badge
          label={`${exercise.defaultSets} × ${exercise.defaultReps}`}
          variant="primary"
          icon={<Repeat size={10} color={colors.primary} />}
          style={styles.badgeMargin}
        />
      </View>
    </Card>
  );
});

ExerciseCard.displayName = 'ExerciseCard';

const styles = StyleSheet.create({
  card: {
    marginBottom: Spacing.sm,
    padding: Spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  nameCol: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  name: {
    fontSize: Typography.sizes.body,
    fontWeight: Typography.weights.bold,
    marginBottom: 2,
  },
  targetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  targetText: {
    fontSize: Typography.sizes.caption,
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  badgeMargin: {
    marginLeft: 6,
  },
});
