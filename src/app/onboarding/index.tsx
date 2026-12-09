import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Activity,
  ArrowRight,
  Check,
  Dumbbell,
  Flame,
  Heart,
  LucideIcon,
  Sparkles,
  Trophy,
} from 'lucide-react-native';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { BorderRadius, Spacing, Typography } from '@/constants/theme';
import { useAuthStore } from '@/store/authStore';
import { useTheme } from '@/store/themeStore';
import { ExperienceLevel, FitnessGoal } from '@/types';

const GOALS: { id: FitnessGoal; label: string; desc: string; icon: LucideIcon }[] = [
  {
    id: 'muscle_gain',
    label: 'Build Muscle & Hypertrophy',
    desc: 'Targeted strength training to build lean muscle mass',
    icon: Dumbbell,
  },
  {
    id: 'weight_loss',
    label: 'Lose Fat & Shred',
    desc: 'High-calorie burn and intense metabolic conditioning',
    icon: Flame,
  },
  {
    id: 'strength',
    label: 'Pure Strength & Power',
    desc: 'Heavy compound lifts to boost 1-Rep Max numbers',
    icon: Trophy,
  },
  {
    id: 'endurance',
    label: 'Stamina & Cardio Endurance',
    desc: 'Improve heart health, stamina, and workout capacity',
    icon: Heart,
  },
  {
    id: 'general_fitness',
    label: 'Overall Health & Mobility',
    desc: 'Feel energised, improve posture, and stay active',
    icon: Activity,
  },
];

const EXPERIENCE_LEVELS: { id: ExperienceLevel; label: string; desc: string }[] = [
  {
    id: 'beginner',
    label: 'Beginner',
    desc: 'New to resistance training or returning after a break (0-1 yr)',
  },
  {
    id: 'intermediate',
    label: 'Intermediate',
    desc: 'Consistent lifting habits and familiar with form (1-3 yrs)',
  },
  {
    id: 'advanced',
    label: 'Advanced',
    desc: 'Dedicated athlete with heavy compound mastery (3+ yrs)',
  },
];

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function OnboardingScreen() {
  const { completeOnboarding } = useAuthStore();
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(1);

  // Form State
  const [selectedGoal, setSelectedGoal] = useState<FitnessGoal>('muscle_gain');
  const [selectedLevel, setSelectedLevel] = useState<ExperienceLevel>('intermediate');
  const [userName, setUserName] = useState('');
  const [height, setHeight] = useState('175');
  const [weight, setWeight] = useState('75');
  const [targetWeight, setTargetWeight] = useState('78');
  const [selectedDays, setSelectedDays] = useState<string[]>(['Mon', 'Wed', 'Fri']);

  const totalSteps = 4;
  const progress = (step / totalSteps) * 100;

  const toggleDay = (day: string) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleNext = async () => {
    if (step < totalSteps) {
      setStep(step + 1);
    } else {
      // Finalize onboarding
      await completeOnboarding({
        name: userName.trim() || 'Athlete',
        fitnessGoal: selectedGoal,
        experienceLevel: selectedLevel,
        heightCm: parseInt(height, 10) || 175,
        weightKg: parseFloat(weight) || 75,
        targetWeightKg: parseFloat(targetWeight) || 75,
        preferredWorkoutDays: selectedDays,
      });

      router.replace('/(tabs)');
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
      {/* Top Progress bar */}
      <View style={styles.progressHeader}>
        <ProgressBar progress={progress} height={4} color={colors.primary} />
        <View style={styles.stepInfoRow}>
          <Text style={[styles.stepCount, { color: colors.textMuted }]}>
            Step {step} of {totalSteps}
          </Text>
          {step > 1 && (
            <TouchableOpacity onPress={() => setStep(step - 1)}>
              <Text style={[styles.backBtnText, { color: colors.primary }]}>Back</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* STEP 1: WELCOME & GOAL SELECTION */}
        {step === 1 && (
          <View>
            <View
              style={[
                styles.iconPill,
                {
                  backgroundColor: isDark ? colors.primaryGlow : 'rgba(132, 204, 22, 0.15)',
                },
              ]}
            >
              <Sparkles size={16} color={colors.primary} />
              <Text style={[styles.iconPillText, { color: colors.primary }]}>WELCOME TO PULSEFIT</Text>
            </View>
            <Text style={[styles.title, { color: colors.text }]}>What is your primary fitness goal?</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              We will customize your workout volume and daily recommendations.
            </Text>

            <View style={styles.optionsList}>
              {GOALS.map((goal) => {
                const isSelected = selectedGoal === goal.id;
                const IconComponent = goal.icon;
                return (
                  <Card
                    key={goal.id}
                    highlighted={isSelected}
                    onPress={() => setSelectedGoal(goal.id)}
                    style={[
                      styles.optionCard,
                      isSelected && {
                        backgroundColor: isDark ? '#191924' : '#F0FDF4',
                        borderColor: colors.primary,
                      },
                    ]}
                  >
                    <View style={styles.optionRow}>
                      <View
                        style={[
                          styles.optionIconCircle,
                          { backgroundColor: colors.surfaceElevated },
                          isSelected && { backgroundColor: colors.primary },
                        ]}
                      >
                        <IconComponent
                          size={20}
                          color={isSelected ? colors.textOnPrimary : colors.primary}
                        />
                      </View>
                      <View style={styles.optionTextCol}>
                        <Text style={[styles.optionTitle, { color: colors.text }]}>{goal.label}</Text>
                        <Text style={[styles.optionDesc, { color: colors.textSecondary }]}>{goal.desc}</Text>
                      </View>
                      {isSelected && (
                        <Check size={18} color={colors.primary} strokeWidth={3} />
                      )}
                    </View>
                  </Card>
                );
              })}
            </View>
          </View>
        )}

        {/* STEP 2: EXPERIENCE LEVEL */}
        {step === 2 && (
          <View>
            <Text style={[styles.title, { color: colors.text }]}>What is your experience level?</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              This tunes starting weights, set structures, and rest durations.
            </Text>

            <View style={styles.optionsList}>
              {EXPERIENCE_LEVELS.map((lvl) => {
                const isSelected = selectedLevel === lvl.id;
                return (
                  <Card
                    key={lvl.id}
                    highlighted={isSelected}
                    onPress={() => setSelectedLevel(lvl.id)}
                    style={[
                      styles.optionCard,
                      isSelected && {
                        backgroundColor: isDark ? '#191924' : '#F0FDF4',
                        borderColor: colors.primary,
                      },
                    ]}
                  >
                    <View style={styles.optionRow}>
                      <View style={styles.optionTextCol}>
                        <Text style={[styles.optionTitle, { color: colors.text }]}>{lvl.label}</Text>
                        <Text style={[styles.optionDesc, { color: colors.textSecondary }]}>{lvl.desc}</Text>
                      </View>
                      {isSelected && (
                        <Check size={18} color={colors.primary} strokeWidth={3} />
                      )}
                    </View>
                  </Card>
                );
              })}
            </View>
          </View>
        )}

        {/* STEP 3: BIOMETRICS & PROFILE */}
        {step === 3 && (
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Tell us about your body</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Accurate measurements allow us to calculate BMI and calories burned.
            </Text>

            <View style={styles.formSection}>
              <Input
                label="Your Name / Nickname"
                placeholder="e.g. Alex"
                value={userName}
                onChangeText={setUserName}
              />

              <Input
                label="Height (cm)"
                placeholder="175"
                keyboardType="numeric"
                value={height}
                onChangeText={setHeight}
              />

              <View style={styles.twoCol}>
                <Input
                  label="Current Weight (kg)"
                  placeholder="75"
                  keyboardType="decimal-pad"
                  value={weight}
                  onChangeText={setWeight}
                  containerStyle={{ flex: 1 }}
                />
                <Input
                  label="Target Weight (kg)"
                  placeholder="78"
                  keyboardType="decimal-pad"
                  value={targetWeight}
                  onChangeText={setTargetWeight}
                  containerStyle={{ flex: 1 }}
                />
              </View>
            </View>
          </View>
        )}

        {/* STEP 4: WORKOUT DAYS SCHEDULE */}
        {step === 4 && (
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Select your workout days</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Consistency is everything. We recommend 3 to 4 days per week.
            </Text>

            <View style={styles.daysPickerGrid}>
              {DAYS.map((day) => {
                const isSelected = selectedDays.includes(day);
                return (
                  <TouchableOpacity
                    key={day}
                    style={[
                      styles.dayChoiceBtn,
                      {
                        backgroundColor: colors.surfaceElevated,
                        borderColor: colors.border,
                      },
                      isSelected && {
                        backgroundColor: colors.primary,
                        borderColor: colors.primary,
                      },
                    ]}
                    onPress={() => toggleDay(day)}
                  >
                    <Text
                      style={[
                        styles.dayChoiceText,
                        { color: colors.textSecondary },
                        isSelected && { color: colors.textOnPrimary },
                      ]}
                    >
                      {day}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Card style={[styles.scheduleSummaryCard, { backgroundColor: colors.surfaceElevated }]}>
              <Text style={[styles.summaryTitle, { color: colors.primary }]}>Commitment Plan:</Text>
              <Text style={[styles.summaryText, { color: colors.text }]}>
                {selectedDays.length} sessions per week (
                {selectedDays.join(', ') || 'No days chosen yet'})
              </Text>
            </Card>
          </View>
        )}
      </ScrollView>

      {/* Footer Navigation Button */}
      <View
        style={[
          styles.footer,
          {
            backgroundColor: isDark ? '#121219' : colors.surface,
            borderTopColor: colors.border,
            paddingBottom: Spacing.lg + insets.bottom,
          },
        ]}
      >
        <Button
          title={step === totalSteps ? 'Get Started' : 'Continue'}
          size="lg"
          variant="primary"
          onPress={handleNext}
          iconRight={<ArrowRight size={18} color={colors.textOnPrimary} />}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  progressHeader: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
  },
  stepInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.sm,
  },
  stepCount: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.semibold,
  },
  backBtnText: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.bold,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: 100,
  },
  iconPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: BorderRadius.full,
    marginBottom: Spacing.sm,
  },
  iconPillText: {
    fontSize: Typography.sizes.tiny,
    fontWeight: Typography.weights.heavy,
    letterSpacing: 0.5,
  },
  title: {
    fontSize: Typography.sizes.title1,
    fontWeight: Typography.weights.heavy,
    marginBottom: Spacing.xs,
  },
  subtitle: {
    fontSize: Typography.sizes.body,
    lineHeight: 22,
    marginBottom: Spacing.xl,
  },
  optionsList: {
    gap: Spacing.md,
  },
  optionCard: {
    padding: Spacing.md,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  optionIconCircle: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTextCol: {
    flex: 1,
  },
  optionTitle: {
    fontSize: Typography.sizes.subhead,
    fontWeight: Typography.weights.bold,
  },
  optionDesc: {
    fontSize: Typography.sizes.caption,
    marginTop: 2,
    lineHeight: 18,
  },
  formSection: {
    gap: Spacing.sm,
  },
  twoCol: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  daysPickerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
    justifyContent: 'center',
    marginVertical: Spacing.md,
  },
  dayChoiceBtn: {
    width: 64,
    height: 64,
    borderRadius: BorderRadius.lg,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayChoiceText: {
    fontSize: Typography.sizes.subhead,
    fontWeight: Typography.weights.bold,
  },
  scheduleSummaryCard: {
    marginTop: Spacing.lg,
  },
  summaryTitle: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.bold,
    marginBottom: 2,
  },
  summaryText: {
    fontSize: Typography.sizes.subhead,
    fontWeight: Typography.weights.semibold,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: Spacing.lg,
    borderTopWidth: 1,
  },
});
