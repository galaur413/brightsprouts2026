import React, { useCallback, useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet, ActivityIndicator, View } from 'react-native';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { RootNavigator } from './navigation/RootNavigator';
import { colors } from './theme';

const MIN_SPLASH_MS = 2000;

SplashScreen.preventAutoHideAsync();

export default function App() {
  const [fontsLoaded] = useFonts({
    'SuperbusyActivity-Regular': require('../assets/fonts/SuperbusyActivity-Regular.ttf'),
    'SuperbusyActivity-Outline': require('../assets/fonts/SuperbusyActivity-Outline.ttf'),
    'SuperbusyActivity-Text': require('../assets/fonts/Superbusy Activity Text.ttf'),
  });
  const [minTimePassed, setMinTimePassed] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMinTimePassed(true), MIN_SPLASH_MS);
    return () => clearTimeout(timer);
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
    <GestureHandlerRootView style={styles.root} onLayout={onLayoutRootView}>
      <NavigationContainer>
        <RootNavigator />
      </NavigationContainer>
    </GestureHandlerRootView>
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
