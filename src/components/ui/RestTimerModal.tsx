import React, { useEffect } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Bell, FastForward, Pause, Play, Plus, X } from 'lucide-react-native';
import { BorderRadius, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/store/themeStore';
import { useWorkoutStore } from '@/store/workoutStore';
import { formatTimerDisplay } from '@/utils/formatters';
import { ProgressBar } from './ProgressBar';

export const RestTimerModal: React.FC = () => {
  const { colors, isDark } = useTheme();
  const {
    restTimer,
    tickRestTimer,
    pauseRestTimer,
    resumeRestTimer,
    skipRestTimer,
    addRestTime,
  } = useWorkoutStore();

  // Set interval timer while active
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (restTimer.active && !restTimer.isPaused) {
      interval = setInterval(() => {
        tickRestTimer();
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [restTimer.active, restTimer.isPaused, tickRestTimer]);

  if (!restTimer.active) return null;

  const progress =
    restTimer.targetSeconds > 0
      ? (restTimer.remainingSeconds / restTimer.targetSeconds) * 100
      : 0;

  return (
    <Modal
      transparent
      animationType="fade"
      visible={restTimer.active}
      onRequestClose={skipRestTimer}
    >
      <View style={styles.backdrop}>
        <View
          style={[
            styles.contentCard,
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.borderLight,
            },
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTitleRow}>
              <Bell size={18} color={colors.primary} />
              <Text style={[styles.headerTitle, { color: colors.text }]}>Rest Period</Text>
            </View>
            <TouchableOpacity
              onPress={skipRestTimer}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Large Countdown Display */}
          <View style={styles.timerDisplay}>
            <Text style={[styles.timerText, { color: colors.primary }]}>
              {formatTimerDisplay(restTimer.remainingSeconds)}
            </Text>
            <Text style={[styles.timerSub, { color: colors.textSecondary }]}>
              Catch your breath & hydrate
            </Text>
          </View>

          {/* Progress bar */}
          <ProgressBar
            progress={progress}
            height={6}
            color={colors.primary}
            style={styles.progressBar}
          />

          {/* Controls */}
          <View style={styles.controlsRow}>
            {/* -15s */}
            <TouchableOpacity
              style={[
                styles.adjustButton,
                {
                  backgroundColor: colors.surfaceCard,
                  borderColor: colors.border,
                },
              ]}
              onPress={() => addRestTime(-15)}
            >
              <Text style={[styles.adjustText, { color: colors.text }]}>-15s</Text>
            </TouchableOpacity>

            {/* Play/Pause */}
            <TouchableOpacity
              style={[styles.mainControlButton, { backgroundColor: colors.primary }]}
              onPress={restTimer.isPaused ? resumeRestTimer : pauseRestTimer}
            >
              {restTimer.isPaused ? (
                <Play size={24} color={colors.textOnPrimary} fill={colors.textOnPrimary} />
              ) : (
                <Pause size={24} color={colors.textOnPrimary} fill={colors.textOnPrimary} />
              )}
            </TouchableOpacity>

            {/* +30s */}
            <TouchableOpacity
              style={[
                styles.adjustButton,
                {
                  backgroundColor: colors.surfaceCard,
                  borderColor: colors.border,
                },
              ]}
              onPress={() => addRestTime(30)}
            >
              <Plus size={14} color={colors.text} />
              <Text style={[styles.adjustText, { color: colors.text }]}>30s</Text>
            </TouchableOpacity>
          </View>

          {/* Skip button */}
          <TouchableOpacity style={styles.skipButton} onPress={skipRestTimer}>
            <FastForward size={16} color={colors.textSecondary} />
            <Text style={[styles.skipText, { color: colors.textSecondary }]}>Skip Rest</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  contentCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    borderWidth: 1,
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: Spacing.lg,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: Typography.sizes.subhead,
    fontWeight: Typography.weights.bold,
  },
  timerDisplay: {
    alignItems: 'center',
    marginVertical: Spacing.md,
  },
  timerText: {
    fontSize: 56,
    fontWeight: Typography.weights.heavy,
    letterSpacing: 2,
    fontVariant: ['tabular-nums'],
  },
  timerSub: {
    fontSize: Typography.sizes.caption,
    marginTop: 4,
  },
  progressBar: {
    width: '100%',
    marginVertical: Spacing.lg,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.lg,
    width: '100%',
    marginBottom: Spacing.lg,
  },
  adjustButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: BorderRadius.full,
  },
  adjustText: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.bold,
  },
  mainControlButton: {
    width: 60,
    height: 60,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  skipText: {
    fontSize: Typography.sizes.subhead,
    fontWeight: Typography.weights.medium,
  },
});
