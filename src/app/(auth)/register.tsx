import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Lock, Mail, User, Zap } from 'lucide-react-native';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { BorderRadius, Spacing, Typography } from '@/constants/theme';
import { useAuthStore } from '@/store/authStore';
import { useTheme } from '@/store/themeStore';

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters'),
    email: z.string().trim().email('Please enter a valid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string().min(6, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  });

type RegisterFormData = z.infer<typeof registerSchema>;

export default function RegisterScreen() {
  const registerUser = useAuthStore((s) => s.register);
  const isLoading = useAuthStore((s) => s.isLoading);
  const error = useAuthStore((s) => s.error);
  const infoMessage = useAuthStore((s) => s.infoMessage);
  const clearError = useAuthStore((s) => s.clearError);
  const { colors } = useTheme();
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    clearError();
  }, [clearError]);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (data: RegisterFormData) => {
    const success = await registerUser(data.name, data.email, data.password);
    if (success) {
      router.replace('/onboarding');
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Brand Header */}
          <View style={styles.brandContainer}>
            <View style={[styles.logoBadge, { backgroundColor: colors.primary }]}>
              <Zap size={32} color={colors.textOnPrimary} fill={colors.textOnPrimary} />
            </View>
            <Text style={[styles.brandName, { color: colors.text }]}>Join PulseFit</Text>
            <Text style={[styles.brandTagline, { color: colors.textSecondary }]}>
              Start tracking your workout journey
            </Text>
          </View>

          {/* Form */}
          <View
            style={[
              styles.formCard,
              { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.formTitle, { color: colors.text }]}>Create Account</Text>
            <Text style={[styles.formSubtitle, { color: colors.textSecondary }]}>
              Sign up to personalize routines & track PRs
            </Text>

            {Boolean(error) && (
              <View
                testID="register-error-banner"
                style={[
                  styles.banner,
                  { backgroundColor: 'rgba(239, 68, 68, 0.12)', borderColor: colors.error },
                ]}
              >
                <AlertCircle size={16} color={colors.error} />
                <Text style={[styles.bannerText, { color: colors.error }]}>{error}</Text>
              </View>
            )}

            {Boolean(infoMessage) && (
              <View
                testID="register-info-banner"
                style={[
                  styles.banner,
                  { backgroundColor: 'rgba(16, 185, 129, 0.12)', borderColor: colors.success },
                ]}
              >
                <CheckCircle2 size={16} color={colors.success} />
                <Text style={[styles.bannerText, { color: colors.success }]}>{infoMessage}</Text>
              </View>
            )}

            <Controller
              control={control}
              name="name"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  testID="register-name-input"
                  label="Full Name"
                  placeholder="e.g. Jordan Hayes"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  error={errors.name?.message}
                  leftIcon={<User size={18} color={colors.textMuted} />}
                />
              )}
            />

            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  testID="register-email-input"
                  label="Email Address"
                  placeholder="name@example.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  error={errors.email?.message}
                  leftIcon={<Mail size={18} color={colors.textMuted} />}
                />
              )}
            />

            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  testID="register-password-input"
                  label="Password"
                  placeholder="••••••••"
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  error={errors.password?.message}
                  leftIcon={<Lock size={18} color={colors.textMuted} />}
                  rightIcon={
                    showPassword ? (
                      <EyeOff size={18} color={colors.textMuted} />
                    ) : (
                      <Eye size={18} color={colors.textMuted} />
                    )
                  }
                  onRightIconPress={() => setShowPassword(!showPassword)}
                />
              )}
            />

            <Controller
              control={control}
              name="confirmPassword"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  testID="register-confirm-input"
                  label="Confirm Password"
                  placeholder="••••••••"
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  error={errors.confirmPassword?.message}
                  leftIcon={<Lock size={18} color={colors.textMuted} />}
                />
              )}
            />

            <Button
              title="Create Account & Continue"
              size="lg"
              variant="primary"
              loading={isLoading}
              onPress={handleSubmit(onSubmit)}
              style={styles.submitBtn}
            />
          </View>

          {/* Login Link */}
          <View style={styles.loginRow}>
            <Text style={[styles.loginText, { color: colors.textSecondary }]}>
              Already have an account?{' '}
            </Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
              <Text style={[styles.loginLink, { color: colors.primary }]}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.xl,
    flexGrow: 1,
    justifyContent: 'center',
  },
  brandContainer: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  logoBadge: {
    width: 64,
    height: 64,
    borderRadius: BorderRadius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  brandName: {
    fontSize: Typography.sizes.hero,
    fontWeight: Typography.weights.heavy,
    letterSpacing: 1,
  },
  brandTagline: {
    fontSize: Typography.sizes.caption,
    marginTop: 4,
  },
  formCard: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    borderWidth: 1,
  },
  formTitle: {
    fontSize: Typography.sizes.title2,
    fontWeight: Typography.weights.heavy,
  },
  formSubtitle: {
    fontSize: Typography.sizes.caption,
    marginTop: 2,
    marginBottom: Spacing.lg,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginBottom: Spacing.md,
  },
  bannerText: {
    flex: 1,
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.medium,
  },
  submitBtn: {
    marginTop: Spacing.sm,
  },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: Spacing.xl,
  },
  loginText: {
    fontSize: Typography.sizes.subhead,
  },
  loginLink: {
    fontSize: Typography.sizes.subhead,
    fontWeight: Typography.weights.bold,
  },
});
