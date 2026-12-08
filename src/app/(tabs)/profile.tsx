import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  Bell,
  Calendar,
  Camera,
  Check,
  ChevronRight,
  Database,
  Edit2,
  LogOut,
  LucideIcon,
  Moon,
  Scale,
  Settings,
  Sun,
  Volume2,
} from 'lucide-react-native';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { BorderRadius, Spacing, Typography } from '@/constants/theme';
import { NotificationService } from '@/services/notifications';
import { isSupabaseConfigured } from '@/services/supabase';
import { useAuthStore } from '@/store/authStore';
import { ThemePreference, useTheme } from '@/store/themeStore';
import { calculateBMI } from '@/utils/calculations';
import { formatWeight } from '@/utils/formatters';

const DAYS_OF_WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function ProfileScreen() {
  const { colors, isDark, themePreference, setThemePreference } = useTheme();
  const {
    user,
    avatarDisplayUrl,
    isUploadingAvatar,
    updateProfile,
    uploadAvatar,
    logout,
  } = useAuthStore();
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [supabaseModalVisible, setSupabaseModalVisible] = useState(false);

  // Edit form state
  const [editName, setEditName] = useState(user?.name || '');
  const [editHeight, setEditHeight] = useState(user?.heightCm?.toString() || '175');
  const [editWeight, setEditWeight] = useState(user?.weightKg?.toString() || '75');
  const [editTargetWeight, setEditTargetWeight] = useState(
    user?.targetWeightKg?.toString() || '75'
  );

  const preferredUnit = user?.preferredUnit ?? 'metric';
  const bmiInfo = calculateBMI(user?.weightKg || 75, user?.heightCm || 175);
  const supabaseConnected = isSupabaseConfigured();

  const handleToggleNotifications = async (val: boolean) => {
    if (val) {
      const granted = await NotificationService.requestPermissions();
      if (granted) {
        await NotificationService.scheduleWorkoutReminder(8, 0);
        updateProfile({ notificationsEnabled: true });
        Alert.alert('Notifications Enabled', 'Daily workout reminders are active for 8:00 AM.');
      } else {
        Alert.alert('Permission Denied', 'Please allow notifications in your device settings.');
      }
    } else {
      await NotificationService.cancelAll();
      updateProfile({ notificationsEnabled: false });
    }
  };

  const handleToggleWorkoutDay = (day: string) => {
    const current = user?.preferredWorkoutDays || [];
    const updated = current.includes(day)
      ? current.filter((d) => d !== day)
      : [...current, day];
    updateProfile({ preferredWorkoutDays: updated });
  };

  const handleSaveProfile = async () => {
    const h = parseInt(editHeight, 10);
    const w = parseFloat(editWeight);
    const tw = parseFloat(editTargetWeight);

    if (isNaN(h) || isNaN(w)) {
      Alert.alert('Invalid Input', 'Please enter valid numbers for height and weight.');
      return;
    }

    const saved = await updateProfile({
      name: editName.trim() || user?.name || 'Athlete',
      heightCm: h,
      weightKg: w,
      targetWeightKg: isNaN(tw) ? w : tw,
    });

    if (!saved) {
      Alert.alert(
        'Update Failed',
        useAuthStore.getState().error ?? 'Could not save profile changes.'
      );
      return;
    }

    setEditModalVisible(false);
    Alert.alert('Success', 'Profile updated successfully.');
  };

  const handlePickAvatar = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Permission Required',
        'Please allow photo library access to upload a profile picture.'
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (result.canceled || !result.assets?.[0]) {
      return;
    }

    const asset = result.assets[0];
    const ok = await uploadAvatar(asset.uri, asset.mimeType ?? 'image/jpeg');
    if (ok) {
      Alert.alert('Avatar Updated', 'Your profile photo has been uploaded securely.');
    } else {
      Alert.alert(
        'Upload Failed',
        useAuthStore.getState().error ?? 'Could not upload profile photo.'
      );
    }
  };

  const handleLogout = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/(auth)/login');
        },
      },
    ]);
  };

  const THEME_OPTIONS: { id: ThemePreference; title: string; subtitle: string; icon: LucideIcon }[] = [
    {
      id: 'light',
      title: 'Light Mode',
      subtitle: 'Clean & high-contrast slate theme',
      icon: Sun,
    },
    {
      id: 'dark',
      title: 'Dark Mode',
      subtitle: 'Stealth charcoal fitness aesthetic',
      icon: Moon,
    },
    {
      id: 'system',
      title: 'System Default',
      subtitle: 'Automatically sync with device appearance',
      icon: Settings,
    },
  ];

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Account & Settings</Text>
          <TouchableOpacity
            style={[
              styles.editBtn,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
              },
            ]}
            onPress={() => {
              setEditName(user?.name || '');
              setEditHeight(user?.heightCm?.toString() || '175');
              setEditWeight(user?.weightKg?.toString() || '75');
              setEditTargetWeight(user?.targetWeightKg?.toString() || '75');
              setEditModalVisible(true);
            }}
          >
            <Edit2 size={16} color={colors.primary} />
            <Text style={[styles.editBtnText, { color: colors.primary }]}>Edit</Text>
          </TouchableOpacity>
        </View>

        {/* User Profile Card */}
        <Card style={styles.profileCard}>
          <View style={styles.avatarRow}>
            <TouchableOpacity
              accessibilityLabel="Change profile photo"
              onPress={handlePickAvatar}
              disabled={isUploadingAvatar}
              style={styles.avatarWrapper}
            >
              <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
                {isUploadingAvatar ? (
                  <ActivityIndicator size="small" color={colors.textOnPrimary} />
                ) : avatarDisplayUrl ? (
                  <Image source={{ uri: avatarDisplayUrl }} style={styles.avatarImage} />
                ) : (
                  <Text style={[styles.avatarText, { color: colors.textOnPrimary }]}>
                    {user?.name ? user.name[0].toUpperCase() : 'U'}
                  </Text>
                )}
              </View>
              <View
                style={[
                  styles.cameraBadge,
                  { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                ]}
              >
                <Camera size={12} color={colors.primary} />
              </View>
            </TouchableOpacity>
            <View style={styles.userInfo}>
              <Text style={[styles.userName, { color: colors.text }]}>
                {user?.name || 'Athlete'}
              </Text>
              <Text style={[styles.userEmail, { color: colors.textSecondary }]}>
                {user?.email || 'user@pulsefit.app'}
              </Text>
              <View style={styles.userBadges}>
                <Badge label="PRO ATHLETE" variant="primary" />
                <Badge
                  label={user?.experienceLevel || 'Intermediate'}
                  variant="neutral"
                />
              </View>
            </View>
          </View>
        </Card>

        {/* Body Stats Overview */}
        <Card style={styles.statsCard}>
          <View style={styles.statsRow}>
            <View style={styles.statCol}>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>Height</Text>
              <Text style={[styles.statVal, { color: colors.text }]}>
                {user?.heightCm || 175} cm
              </Text>
            </View>

            <View style={[styles.statDivider, { backgroundColor: colors.border }]} />

            <View style={styles.statCol}>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>Weight</Text>
              <Text style={[styles.statVal, { color: colors.text }]}>
                {formatWeight(user?.weightKg || 75, preferredUnit)}
              </Text>
            </View>

            <View style={[styles.statDivider, { backgroundColor: colors.border }]} />

            <View style={styles.statCol}>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>
                BMI ({bmiInfo.category})
              </Text>
              <Text style={[styles.statVal, { color: bmiInfo.color }]}>
                {bmiInfo.bmi}
              </Text>
            </View>
          </View>
        </Card>

        {/* Appearance & Theme Selector */}
        <Text style={[styles.groupHeading, { color: colors.textSecondary }]}>
          Appearance
        </Text>
        <Card style={styles.appearanceCard}>
          {THEME_OPTIONS.map((opt, idx) => {
            const isSelected = themePreference === opt.id;
            const IconComp = opt.icon;
            return (
              <React.Fragment key={opt.id}>
                {idx > 0 && <View style={[styles.settingDivider, { backgroundColor: colors.border }]} />}
                <TouchableOpacity
                  style={[
                    styles.themeOptionRow,
                    isSelected && { backgroundColor: isDark ? 'rgba(204, 255, 0, 0.05)' : 'rgba(132, 204, 22, 0.08)' },
                  ]}
                  activeOpacity={0.7}
                  onPress={() => setThemePreference(opt.id)}
                >
                  <View style={styles.themeOptionLeft}>
                    <View
                      style={[
                        styles.themeIconBox,
                        {
                          backgroundColor: isSelected ? colors.primaryGlow : colors.surfaceElevated,
                          borderColor: isSelected ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <IconComp
                        size={20}
                        color={isSelected ? colors.primary : colors.textSecondary}
                      />
                    </View>
                    <View>
                      <Text
                        style={[
                          styles.themeOptionTitle,
                          {
                            color: isSelected ? colors.primary : colors.text,
                            fontWeight: isSelected ? Typography.weights.bold : Typography.weights.semibold,
                          },
                        ]}
                      >
                        {opt.title}
                      </Text>
                      <Text style={[styles.themeOptionSub, { color: colors.textSecondary }]}>
                        {opt.subtitle}
                      </Text>
                    </View>
                  </View>

                  <View
                    style={[
                      styles.radioCircle,
                      {
                        borderColor: isSelected ? colors.primary : colors.border,
                        backgroundColor: isSelected ? colors.primary : 'transparent',
                      },
                    ]}
                  >
                    {isSelected && <Check size={12} color={colors.textOnPrimary} strokeWidth={3} />}
                  </View>
                </TouchableOpacity>
              </React.Fragment>
            );
          })}
        </Card>

        {/* Workout Days Schedule */}
        <Card style={styles.scheduleCard}>
          <View style={styles.scheduleHeader}>
            <View style={styles.scheduleTitleRow}>
              <Calendar size={18} color={colors.primary} />
              <Text style={[styles.sectionHeading, { color: colors.text }]}>Weekly Schedule</Text>
            </View>
            <Text style={[styles.scheduleSubText, { color: colors.primary }]}>
              {(user?.preferredWorkoutDays || []).length} days / week
            </Text>
          </View>

          <View style={styles.daysContainer}>
            {DAYS_OF_WEEK.map((day) => {
              const isSelected = (user?.preferredWorkoutDays || []).includes(day);
              return (
                <TouchableOpacity
                  key={day}
                  style={[
                    styles.dayButton,
                    {
                      backgroundColor: isSelected ? colors.primary : colors.surfaceElevated,
                      borderColor: isSelected ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => handleToggleWorkoutDay(day)}
                >
                  <Text
                    style={[
                      styles.dayBtnText,
                      {
                        color: isSelected ? colors.textOnPrimary : colors.textMuted,
                      },
                    ]}
                  >
                    {day}
                  </Text>
                  {isSelected && <Check size={12} color={colors.textOnPrimary} strokeWidth={3} />}
                </TouchableOpacity>
              );
            })}
          </View>
        </Card>

        {/* Preferences & Settings */}
        <Text style={[styles.groupHeading, { color: colors.textSecondary }]}>
          App Preferences
        </Text>
        <Card style={styles.settingsCard}>
          {/* Daily Notifications */}
          <View style={styles.settingRow}>
            <View style={styles.settingLeft}>
              <View style={[styles.settingIcon, { backgroundColor: colors.surfaceElevated }]}>
                <Bell size={18} color={colors.primary} />
              </View>
              <View>
                <Text style={[styles.settingTitle, { color: colors.text }]}>Workout Reminders</Text>
                <Text style={[styles.settingSub, { color: colors.textMuted }]}>
                  Daily push notifications at 8:00 AM
                </Text>
              </View>
            </View>
            <Switch
              value={user?.notificationsEnabled ?? true}
              onValueChange={handleToggleNotifications}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={user?.notificationsEnabled ? colors.textOnPrimary : '#f4f3f4'}
            />
          </View>

          <View style={[styles.settingDivider, { backgroundColor: colors.border }]} />

          {/* Rest Timer Audio */}
          <View style={styles.settingRow}>
            <View style={styles.settingLeft}>
              <View style={[styles.settingIcon, { backgroundColor: colors.surfaceElevated }]}>
                <Volume2 size={18} color={colors.cyan} />
              </View>
              <View>
                <Text style={[styles.settingTitle, { color: colors.text }]}>Rest Timer Alerts</Text>
                <Text style={[styles.settingSub, { color: colors.textMuted }]}>
                  Alert sound & haptic on set completion
                </Text>
              </View>
            </View>
            <Switch
              value={user?.restTimerSound ?? true}
              onValueChange={(val) => {
                void updateProfile({ restTimerSound: val });
              }}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={user?.restTimerSound ? colors.textOnPrimary : '#f4f3f4'}
            />
          </View>

          <View style={[styles.settingDivider, { backgroundColor: colors.border }]} />

          {/* Units */}
          <TouchableOpacity
            style={styles.settingRow}
            onPress={() => {
              const nextUnit = user?.preferredUnit === 'metric' ? 'imperial' : 'metric';
              updateProfile({ preferredUnit: nextUnit });
            }}
          >
            <View style={styles.settingLeft}>
              <View style={[styles.settingIcon, { backgroundColor: colors.surfaceElevated }]}>
                <Scale size={18} color={colors.orange} />
              </View>
              <View>
                <Text style={[styles.settingTitle, { color: colors.text }]}>Measurement Units</Text>
                <Text style={[styles.settingSub, { color: colors.textMuted }]}>
                  {user?.preferredUnit === 'imperial' ? 'Imperial (lbs, ft)' : 'Metric (kg, cm)'}
                </Text>
              </View>
            </View>
            <View style={styles.unitPill}>
              <Text style={[styles.unitPillText, { color: colors.textSecondary }]}>
                {user?.preferredUnit?.toUpperCase() || 'METRIC'}
              </Text>
              <ChevronRight size={16} color={colors.textSecondary} />
            </View>
          </TouchableOpacity>
        </Card>

        {/* Supabase Cloud Sync Card */}
        <Text style={[styles.groupHeading, { color: colors.textSecondary }]}>
          Cloud & Database
        </Text>
        <Card
          style={styles.supabaseCard}
          onPress={() => setSupabaseModalVisible(true)}
        >
          <View style={styles.supabaseRow}>
            <View
              style={[
                styles.supabaseIcon,
                {
                  backgroundColor: supabaseConnected ? colors.primary : colors.surfaceElevated,
                  borderColor: supabaseConnected ? colors.primary : colors.border,
                },
              ]}
            >
              <Database
                size={20}
                color={supabaseConnected ? colors.textOnPrimary : colors.primary}
              />
            </View>
            <View style={styles.supabaseTextCol}>
              <View style={styles.supabaseStatusRow}>
                <Text style={[styles.supabaseTitle, { color: colors.text }]}>Supabase Cloud Backend</Text>
                <Badge
                  label={supabaseConnected ? 'Connected' : 'Offline / Local'}
                  variant={supabaseConnected ? 'primary' : 'neutral'}
                />
              </View>
              <Text style={[styles.supabaseSub, { color: colors.textSecondary }]}>
                {supabaseConnected
                  ? 'All workout sessions synced to PostgreSQL'
                  : 'Operating in fast local offline mode with AsyncStorage'}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textSecondary} />
          </View>
        </Card>

        {/* Logout Button */}
        <Button
          title="Log Out of PulseFit"
          variant="secondary"
          onPress={handleLogout}
          icon={<LogOut size={16} color={colors.error} />}
          textStyle={{ color: colors.error }}
          style={[styles.logoutBtn, { borderColor: `${colors.error}66` }]}
        />
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal
        visible={editModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalContent, { backgroundColor: colors.surfaceElevated, borderColor: colors.borderLight }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Edit Profile</Text>
            <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
              Keep your fitness biometrics up to date
            </Text>

            <Input
              label="Full Name"
              value={editName}
              onChangeText={setEditName}
            />
            <Input
              label="Height (cm)"
              value={editHeight}
              keyboardType="numeric"
              onChangeText={setEditHeight}
            />
            <Input
              label="Weight (kg)"
              value={editWeight}
              keyboardType="decimal-pad"
              onChangeText={setEditWeight}
            />
            <Input
              label="Target Goal Weight (kg)"
              value={editTargetWeight}
              keyboardType="decimal-pad"
              onChangeText={setEditTargetWeight}
            />

            <View style={styles.modalBtnRow}>
              <Button
                title="Cancel"
                variant="secondary"
                onPress={() => setEditModalVisible(false)}
                style={{ flex: 1 }}
              />
              <Button
                title="Save Changes"
                variant="primary"
                onPress={handleSaveProfile}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Supabase Info Modal */}
      <Modal
        visible={supabaseModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setSupabaseModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalContent, { backgroundColor: colors.surfaceElevated, borderColor: colors.borderLight }]}>
            <View style={styles.modalHeaderRow}>
              <Database size={24} color={colors.primary} />
              <Text style={[styles.modalTitle, { color: colors.text }]}>Supabase Architecture</Text>
            </View>

            <Text style={[styles.modalBodyText, { color: colors.textSecondary }]}>
              PulseFit is engineered with an enterprise-ready Supabase backend layer. When
              Supabase credentials are not present, the app gracefully operates using a
              robust local persistence layer (`@react-native-async-storage/async-storage`).
            </Text>

            <View style={[styles.statusBox, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}>
              <Text style={[styles.statusBoxTitle, { color: colors.textMuted }]}>Current Backend Status:</Text>
              <Text style={[styles.statusBoxVal, { color: colors.primary }]}>
                {supabaseConnected
                  ? '✅ Active connection established'
                  : '⚡ Local Offline-First Mode (Ready for API Keys)'}
              </Text>
            </View>

            <Text style={[styles.setupGuideHeading, { color: colors.text }]}>How to connect Supabase:</Text>
            <Text style={[styles.setupStep, { color: colors.textSecondary }]}>1. Copy your Project URL & Anon Key from supabase.com</Text>
            <Text style={[styles.setupStep, { color: colors.textSecondary }]}>2. Add them to `.env` as `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`</Text>
            <Text style={[styles.setupStep, { color: colors.textSecondary }]}>3. Run the SQL schema from `supabase/schema.sql`</Text>

            <Button
              title="Close"
              variant="primary"
              onPress={() => setSupabaseModalVisible(false)}
              style={{ marginTop: Spacing.lg }}
            />
          </View>
        </View>
      </Modal>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  headerTitle: {
    fontSize: Typography.sizes.title1,
    fontWeight: Typography.weights.heavy,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  editBtnText: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.bold,
  },
  profileCard: {
    marginBottom: Spacing.md,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  avatarWrapper: {
    position: 'relative',
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: 64,
    height: 64,
    borderRadius: BorderRadius.full,
  },
  cameraBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 24,
    height: 24,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 28,
    fontWeight: Typography.weights.heavy,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: Typography.sizes.title3,
    fontWeight: Typography.weights.heavy,
  },
  userEmail: {
    fontSize: Typography.sizes.caption,
    marginTop: 2,
    marginBottom: 6,
  },
  userBadges: {
    flexDirection: 'row',
    gap: 6,
  },
  statsCard: {
    marginBottom: Spacing.md,
    paddingVertical: Spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statCol: {
    flex: 1,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: Typography.sizes.tiny,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  statVal: {
    fontSize: Typography.sizes.body,
    fontWeight: Typography.weights.heavy,
  },
  statDivider: {
    width: 1,
    height: 28,
  },
  appearanceCard: {
    marginBottom: Spacing.lg,
    padding: 0,
    overflow: 'hidden',
  },
  themeOptionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
  },
  themeOptionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },
  themeIconBox: {
    width: 38,
    height: 38,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeOptionTitle: {
    fontSize: Typography.sizes.subhead,
  },
  themeOptionSub: {
    fontSize: Typography.sizes.tiny,
    marginTop: 2,
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: Spacing.sm,
  },
  scheduleCard: {
    marginBottom: Spacing.lg,
  },
  scheduleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  scheduleTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionHeading: {
    fontSize: Typography.sizes.subhead,
    fontWeight: Typography.weights.bold,
  },
  scheduleSubText: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.semibold,
  },
  daysContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dayButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    minWidth: 42,
    gap: 2,
  },
  dayBtnText: {
    fontSize: Typography.sizes.tiny,
    fontWeight: Typography.weights.bold,
  },
  groupHeading: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.bold,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: Spacing.sm,
    marginTop: Spacing.sm,
  },
  settingsCard: {
    marginBottom: Spacing.md,
    padding: 0,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingTitle: {
    fontSize: Typography.sizes.subhead,
    fontWeight: Typography.weights.semibold,
  },
  settingSub: {
    fontSize: Typography.sizes.tiny,
    marginTop: 2,
  },
  settingDivider: {
    height: 1,
  },
  unitPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  unitPillText: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.bold,
  },
  supabaseCard: {
    marginBottom: Spacing.lg,
  },
  supabaseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  supabaseIcon: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  supabaseTextCol: {
    flex: 1,
  },
  supabaseStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  supabaseTitle: {
    fontSize: Typography.sizes.subhead,
    fontWeight: Typography.weights.bold,
  },
  supabaseSub: {
    fontSize: Typography.sizes.tiny,
  },
  logoutBtn: {
    marginTop: Spacing.sm,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  modalContent: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    borderWidth: 1,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  modalTitle: {
    fontSize: Typography.sizes.title2,
    fontWeight: Typography.weights.heavy,
    marginBottom: 4,
  },
  modalSubtitle: {
    fontSize: Typography.sizes.caption,
    marginBottom: Spacing.lg,
  },
  modalBodyText: {
    fontSize: Typography.sizes.caption,
    lineHeight: 20,
    marginBottom: Spacing.md,
  },
  statusBox: {
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginBottom: Spacing.md,
  },
  statusBoxTitle: {
    fontSize: Typography.sizes.tiny,
    textTransform: 'uppercase',
  },
  statusBoxVal: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.bold,
    marginTop: 2,
  },
  setupGuideHeading: {
    fontSize: Typography.sizes.caption,
    fontWeight: Typography.weights.bold,
    marginBottom: 4,
  },
  setupStep: {
    fontSize: Typography.sizes.tiny,
    marginBottom: 4,
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.md,
  },
});
