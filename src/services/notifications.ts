import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Configure notification behavior
try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
      priority: Notifications.AndroidNotificationPriority.HIGH,
    }),
  });
} catch (e) {
  // Graceful fallback for web/non-supported environments
}

export const NotificationService = {
  async requestPermissions(): Promise<boolean> {
    if (Platform.OS === 'web') return false;

    try {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      return finalStatus === 'granted';
    } catch (error) {
      console.warn('[NotificationService] Permissions error:', error);
      return false;
    }
  },

  async scheduleWorkoutReminder(hour: number = 8, minute: number = 0): Promise<string | null> {
    if (Platform.OS === 'web') return null;

    try {
      const hasPermission = await this.requestPermissions();
      if (!hasPermission) return null;

      // Cancel previous scheduled reminders
      await Notifications.cancelAllScheduledNotificationsAsync();

      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: '🔥 Time for Your Workout!',
          body: 'Your daily routine is waiting. Consistency builds greatness!',
          sound: true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour,
          minute,
        },
      });

      return notificationId;
    } catch (error) {
      console.warn('[NotificationService] Failed to schedule reminder:', error);
      return null;
    }
  },

  async sendRestTimerFinishedNotification(): Promise<void> {
    if (Platform.OS === 'web') return;

    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: '⏱️ Rest Time Finished!',
          body: 'Get ready for your next set. Push through!',
          sound: true,
        },
        trigger: null, // trigger immediately
      });
    } catch (error) {
      console.warn('[NotificationService] Rest timer alert error:', error);
    }
  },

  async cancelAll(): Promise<void> {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
    } catch (error) {
      console.warn('[NotificationService] Cancel notifications error:', error);
    }
  },
};

