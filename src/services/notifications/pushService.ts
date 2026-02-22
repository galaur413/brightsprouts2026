import messaging from '@react-native-firebase/messaging';
import firestore from '@react-native-firebase/firestore';

export const requestPermission = async (): Promise<boolean> => {
  const authStatus = await messaging().requestPermission();
  return (
    authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
    authStatus === messaging.AuthorizationStatus.PROVISIONAL
  );
};

export const registerToken = async (userId: string): Promise<void> => {
  try {
    const token = await messaging().getToken();
    await firestore().collection('users').doc(userId).update({
      fcmToken: token,
    });
  } catch {
    // Token registration failure is non-critical
  }
};

export const setupTokenRefresh = (userId: string): (() => void) => {
  return messaging().onTokenRefresh(async (token) => {
    try {
      await firestore().collection('users').doc(userId).update({
        fcmToken: token,
      });
    } catch {
      // Token update failure is non-critical
    }
  });
};

export const setupForegroundHandler = (): (() => void) => {
  return messaging().onMessage(async (remoteMessage) => {
    // Handle foreground notifications (e.g., show in-app banner)
    // For now, just log — can be enhanced with in-app notification UI
    if (__DEV__) {
      console.log('Foreground notification:', remoteMessage.notification?.title);
    }
  });
};

export const setupBackgroundHandler = (): void => {
  messaging().setBackgroundMessageHandler(async () => {
    // Background messages are handled by the OS notification system
    // This handler is required to be registered for background delivery
  });
};
