import React, { useCallback, useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet, ActivityIndicator, View, Platform, Text } from 'react-native';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { RootNavigator } from './navigation/RootNavigator';
import { colors } from './theme';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import * as iapService from './services/subscription/iapService';
import * as pushService from './services/notifications/pushService';
import { useUserProfileStore } from './stores/userProfileStore';
import { useAuth } from './hooks/useAuth';
import { useFirestoreSync } from './hooks/useFirestoreSync';

const MIN_SPLASH_MS = 2000;

SplashScreen.preventAutoHideAsync();

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF8E1' }}>
          <Text style={{ fontSize: 18, color: '#5A5040', textAlign: 'center', paddingHorizontal: 32 }}>
            Something went wrong.{'\n'}Please restart the app.
          </Text>
        </View>
      );
    }
    return this.props.children;
  }
}

// Register push notification background handler at module scope (required by FCM)
pushService.setupBackgroundHandler();

export default function App() {
  const [fontsLoaded] = useFonts({
    'SuperbusyActivity-Regular': require('../assets/fonts/SuperbusyActivity-Regular.ttf'),
    'SuperbusyActivity-Outline': require('../assets/fonts/SuperbusyActivity-Outline.ttf'),
    'SuperbusyActivity-Text': require('../assets/fonts/SuperbusyActivity-Text.ttf'),
  });
  const [minTimePassed, setMinTimePassed] = useState(false);

  useAuth();
  useFirestoreSync();

  useEffect(() => {
    const timer = setTimeout(() => setMinTimePassed(true), MIN_SPLASH_MS);
    return () => clearTimeout(timer);
  }, []);

  // Configure Google Sign-In (Android only — iOS uses Apple Sign-In)
  useEffect(() => {
    if (Platform.OS === 'android') {
      GoogleSignin.configure({
        webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '469354124388-t7t964vpsaddp26jkoguvi6gqc7i98gm.apps.googleusercontent.com',
      });
    }
  }, []);

  // Initialize IAP connection and listen for purchase updates
  useEffect(() => {
    let unsubListener: (() => void) | undefined;

    const setup = async () => {
      await iapService.initialize();

      if (iapService.isInitialized()) {
        // Global listener: finish transactions and sync premium status
        unsubListener = iapService.addPurchaseListener(async (purchase) => {
          await iapService.finishPurchaseTransaction(purchase);
          const isPremium = await iapService.checkCurrentPremiumStatus();
          useUserProfileStore.getState().setSubscriptionStatus(isPremium ? 'premium' : 'free');
        });

        // Check current premium status on launch (sync stale cache)
        const isPremium = await iapService.checkCurrentPremiumStatus();
        if (isPremium) {
          useUserProfileStore.getState().setSubscriptionStatus('premium');
        }
      }
    };
    setup().catch(() => {});

    return () => {
      unsubListener?.();
    };
  }, []);

  const onLayoutRootView = useCallback(async () => {
    if (fontsLoaded && minTimePassed) {
      await SplashScreen.hideAsync();
    }
  }, [fontsLoaded, minTimePassed]);

  if (!fontsLoaded || !minTimePassed) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <ErrorBoundary>
      <GestureHandlerRootView style={styles.root} onLayout={onLayoutRootView}>
        <NavigationContainer>
          <RootNavigator />
        </NavigationContainer>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
});
