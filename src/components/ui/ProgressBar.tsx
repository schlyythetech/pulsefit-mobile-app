import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Typography } from '@/constants/theme';
import { useTheme } from '@/store/themeStore';

interface ProgressBarProps {
  progress: number; // 0 to 1 or 0 to 100
  color?: string;
  height?: number;
  label?: string;
  showPercentage?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  progress,
  color,
  height = 8,
  label,
  showPercentage = false,
  style,
}) => {
  const { colors, isDark } = useTheme();
  const effectiveColor = color || colors.primary;

  // Normalize to 0-100%
  const normalized = progress > 1 ? Math.min(100, Math.max(0, progress)) : Math.min(100, Math.max(0, progress * 100));

  return (
    <View style={style}>
      {(label || showPercentage) && (
        <View style={styles.textRow}>
          {label && <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>}
          {showPercentage && (
            <Text style={[styles.percentText, { color: colors.text }]}>
              {Math.round(normalized)}%
            </Text>
          )}
        </View>
      )}
      <View
        style={[
          styles.track,
          {
            height,
            borderRadius: height / 2,
            backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)',
          },
        ]}
      >
        <View
          style={[
            styles.fill,
            {
              width: `${normalized}%`,
              backgroundColor: effectiveColor,
              borderRadius: height / 2,
            },
          ]}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  textRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
    alignItems: 'center',
  },
  label: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.medium,
  },
  percentText: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.bold,
  },
  track: {
    width: '100%',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
});
