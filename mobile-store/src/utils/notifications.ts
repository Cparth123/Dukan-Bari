import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { api } from '../lib/api';

let configured = false;

export async function initializeNotifications(appType: 'customer' | 'shopkeeper' = 'shopkeeper') {
  try {
    if (!configured) {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowAlert: true,
          shouldPlaySound: true,
          shouldSetBadge: true,
        }),
      });
      configured = true;
    }

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('chat_alerts', {
        name: 'Live Chat & Partner Alerts',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 150, 250],
        lightColor: '#C63D2F',
        sound: 'default',
      }).catch(() => {});
    }

    const perm = await Notifications.getPermissionsAsync();
    let finalStatus = perm.status;
    if (finalStatus !== 'granted') {
      const req = await Notifications.requestPermissionsAsync();
      finalStatus = req.status;
    }
    if (finalStatus !== 'granted') return null;

    if (Platform.OS === 'web') return null;

    const tokenRes = await Notifications.getExpoPushTokenAsync().catch(() => null);
    const expoPushToken = tokenRes?.data;
    if (expoPushToken) {
      await api.auth
        .registerPushToken({
          push_token: expoPushToken,
          platform: Platform.OS,
          app_type: appType,
        })
        .catch(() => {});
    }
    return expoPushToken || null;
  } catch {
    return null;
  }
}
