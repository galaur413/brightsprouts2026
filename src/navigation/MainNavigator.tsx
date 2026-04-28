import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { MainStackParamList } from './types';
import { MainScreen } from '../screens/MainScreen';
import { GamePlayScreen } from '../screens/GamePlayScreen';
import { AgeVerificationScreen } from '../screens/AgeVerificationScreen';
import { ParentControlsScreen } from '../screens/ParentControlsScreen';
import { MyGamesScreen } from '../screens/MyGamesScreen';
import { CreateGameScreen } from '../screens/CreateGameScreen';
import { EditGameScreen } from '../screens/EditGameScreen';
import { AddImageVoiceCueScreen } from '../screens/AddImageVoiceCueScreen';
import { colors } from '../theme';

const Stack = createNativeStackNavigator<MainStackParamList>();

export const MainNavigator: React.FC = () => {
  return (
    <Stack.Navigator
      initialRouteName="MainScreen"
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="MainScreen" component={MainScreen} />
      <Stack.Screen name="GamePlay" component={GamePlayScreen} />
      <Stack.Screen name="AgeVerification" component={AgeVerificationScreen} />
      <Stack.Screen name="ParentControls" component={ParentControlsScreen} />
      <Stack.Screen name="MyGames" component={MyGamesScreen} />
      <Stack.Screen name="CreateGame" component={CreateGameScreen} />
      <Stack.Screen name="EditGame" component={EditGameScreen} />
      <Stack.Screen name="AddImageVoiceCue" component={AddImageVoiceCueScreen} />
    </Stack.Navigator>
  );
};
