import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet, ActivityIndicator, View } from 'react-native';
import { useFonts } from 'expo-font';
import { RootNavigator } from './navigation/RootNavigator';
import { colors } from './theme';

export default function App() {
  const [fontsLoaded] = useFonts({
    'SuperbusyActivity-Regular': require('../assets/fonts/SuperbusyActivity-Regular.ttf'),
    'SuperbusyActivity-Outline': require('../assets/fonts/SuperbusyActivity-Outline.ttf'),
    'SuperbusyActivity-Text': require('../assets/fonts/Superbusy Activity Text.ttf'),
  });

  if (!fontsLoaded) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={styles.root}>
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
