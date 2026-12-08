import React from 'react';
import { StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import { BorderRadius, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/store/themeStore';

export type BadgeVariant = 'primary' | 'secondary' | 'neutral' | 'difficulty' | 'orange' | 'cyan';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  difficulty?: 'beginner' | 'intermediate' | 'advanced';
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  icon?: React.ReactNode;
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  variant = 'neutral',
  difficulty,
  style,
  textStyle,
  icon,
}) => {
  const { colors, isDark } = useTheme();

  let backgroundColor = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)';
  let textColor = colors.textSecondary;
  let borderColor = colors.border;

  if (difficulty) {
    if (difficulty === 'beginner') {
      backgroundColor = isDark ? 'rgba(16, 185, 129, 0.15)' : 'rgba(22, 163, 74, 0.12)';
      textColor = colors.success;
      borderColor = isDark ? 'rgba(16, 185, 129, 0.3)' : 'rgba(22, 163, 74, 0.25)';
    } else if (difficulty === 'intermediate') {
      backgroundColor = isDark ? 'rgba(245, 158, 11, 0.15)' : 'rgba(217, 119, 6, 0.12)';
      textColor = colors.warning;
      borderColor = isDark ? 'rgba(245, 158, 11, 0.3)' : 'rgba(217, 119, 6, 0.25)';
    } else {
      backgroundColor = isDark ? 'rgba(239, 68, 68, 0.15)' : 'rgba(220, 38, 38, 0.12)';
      textColor = colors.error;
      borderColor = isDark ? 'rgba(239, 68, 68, 0.3)' : 'rgba(220, 38, 38, 0.25)';
    }
  } else {
    switch (variant) {
      case 'primary':
        backgroundColor = colors.primaryGlow;
        textColor = colors.primary;
        borderColor = isDark ? 'rgba(204, 255, 0, 0.4)' : 'rgba(132, 204, 22, 0.35)';
        break;
      case 'secondary':
        backgroundColor = isDark ? 'rgba(16, 185, 129, 0.15)' : 'rgba(22, 163, 74, 0.12)';
        textColor = colors.secondary;
        borderColor = isDark ? 'rgba(16, 185, 129, 0.3)' : 'rgba(22, 163, 74, 0.25)';
        break;
      case 'orange':
        backgroundColor = isDark ? 'rgba(249, 115, 22, 0.15)' : 'rgba(234, 88, 12, 0.12)';
        textColor = colors.orange;
        borderColor = isDark ? 'rgba(249, 115, 22, 0.3)' : 'rgba(234, 88, 12, 0.25)';
        break;
      case 'cyan':
        backgroundColor = isDark ? 'rgba(6, 182, 212, 0.15)' : 'rgba(2, 132, 199, 0.12)';
        textColor = colors.cyan;
        borderColor = isDark ? 'rgba(6, 182, 212, 0.3)' : 'rgba(2, 132, 199, 0.25)';
        break;
    }
  }

  return (
    <View style={[styles.badge, { backgroundColor, borderColor }, style]}>
      {icon && <View style={styles.icon}>{icon}</View>}
      <Text style={[styles.label, { color: textColor }, textStyle]}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 3,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  icon: {
    marginRight: 4,
  },
  label: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.semibold,
    textTransform: 'capitalize',
  },
});
