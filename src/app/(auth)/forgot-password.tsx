import React, { useState } from 'react';
import {
  Alert,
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
import { ArrowLeft, CheckCircle2, Mail, ShieldCheck } from 'lucide-react-native';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { BorderRadius, Spacing, Typography } from '@/constants/theme';
import { getErrorMessage } from '@/services/mappers';
import { isSupabaseConfigured, supabase } from '@/services/supabase';
import { useTheme } from '@/store/themeStore';

export default function ForgotPasswordScreen() {
  const { colors, isDark } = useTheme();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleReset = async () => {
    if (!email || !email.includes('@')) {
      Alert.alert('Invalid Email', 'Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      if (isSupabaseConfigured()) {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase());
        if (error) {
          throw error;
        }
      }
      setSent(true);
    } catch (e: unknown) {
      Alert.alert('Error', getErrorMessage(e, 'Could not send reset link.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <ArrowLeft size={20} color={colors.text} />
            <Text style={[styles.backText, { color: colors.textSecondary }]}>Back to Sign In</Text>
          </TouchableOpacity>

          <View
            style={[
              styles.card,
              { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
            ]}
          >
            <View
              style={[
                styles.iconCircle,
                {
                  backgroundColor: isDark ? colors.primaryGlow : 'rgba(132, 204, 22, 0.15)',
                },
              ]}
            >
              <ShieldCheck size={28} color={colors.primary} />
            </View>

            <Text style={[styles.title, { color: colors.text }]}>Reset Password</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Enter your registered email and we'll send you instructions to reset your password.
            </Text>

            {sent ? (
              <View
                style={[
                  styles.successBox,
                  {
                    backgroundColor: isDark ? 'rgba(16, 185, 129, 0.1)' : 'rgba(22, 163, 74, 0.1)',
                    borderColor: isDark ? 'rgba(16, 185, 129, 0.3)' : 'rgba(22, 163, 74, 0.3)',
                  },
                ]}
              >
                <CheckCircle2 size={24} color={colors.success} />
                <Text style={[styles.successTitle, { color: colors.success }]}>Recovery Email Sent!</Text>
                <Text style={[styles.successSub, { color: colors.textSecondary }]}>
                  Check your inbox for a password reset link.
                </Text>
                <Button
                  title="Return to Sign In"
                  onPress={() => router.replace('/(auth)/login')}
                  style={{ marginTop: Spacing.md }}
                />
              </View>
            ) : (
              <View>
                <Input
                  label="Email Address"
                  placeholder="name@example.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={email}
                  onChangeText={setEmail}
                  leftIcon={<Mail size={18} color={colors.textMuted} />}
                />

                <Button
                  title="Send Reset Instructions"
                  size="lg"
                  loading={loading}
                  onPress={handleReset}
                  style={styles.submitBtn}
                />
              </View>
            )}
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
  scrollContent: {
    padding: Spacing.xl,
    flexGrow: 1,
    justifyContent: 'center',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: Spacing.xl,
  },
  backText: {
    fontSize: Typography.sizes.subhead,
    fontWeight: Typography.weights.semibold,
  },
  card: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    borderWidth: 1,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  title: {
    fontSize: Typography.sizes.title2,
    fontWeight: Typography.weights.heavy,
  },
  subtitle: {
    fontSize: Typography.sizes.caption,
    lineHeight: 18,
    marginTop: 4,
    marginBottom: Spacing.lg,
  },
  submitBtn: {
    marginTop: Spacing.sm,
  },
  successBox: {
    alignItems: 'center',
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
  },
  successTitle: {
    fontSize: Typography.sizes.subhead,
    fontWeight: Typography.weights.bold,
    marginTop: Spacing.sm,
  },
  successSub: {
    fontSize: Typography.sizes.caption,
    textAlign: 'center',
    marginTop: 2,
  },
});
