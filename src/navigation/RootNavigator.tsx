import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from './types';
import { MainNavigator } from './MainNavigator';
import { LoadingScreen } from '../screens/LoadingScreen';
import { LanguageSelectionModal } from '../modals/LanguageSelectionModal';
import { StartTrialModal } from '../modals/StartTrialModal';
import { PlanSelectionModal } from '../modals/PlanSelectionModal';
import { ConfirmationModal } from '../modals/ConfirmationModal';
import { FeedbackModal } from '../modals/FeedbackModal';
import { PackRequestModal } from '../modals/PackRequestModal';
import { RatingPromptModal } from '../modals/RatingPromptModal';
import { EnterShareCodeModal } from '../modals/EnterShareCodeModal';
import { SharedPackPreviewModal } from '../modals/SharedPackPreviewModal';
import { RedeemCodeModal } from '../modals/RedeemCodeModal';

const Stack = createNativeStackNavigator<RootStackParamList>();

export const RootNavigator: React.FC = () => {
  return (
    <Stack.Navigator initialRouteName="Loading" screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Loading" component={LoadingScreen} />
      <Stack.Screen name="Main" component={MainNavigator} />

      <Stack.Group screenOptions={{ presentation: 'modal' }}>
        <Stack.Screen name="LanguageSelection" component={LanguageSelectionModal} />
        <Stack.Screen name="StartTrial" component={StartTrialModal} />
        <Stack.Screen name="PlanSelection" component={PlanSelectionModal} />
        <Stack.Screen name="Confirmation" component={ConfirmationModal} />
        <Stack.Screen name="Feedback" component={FeedbackModal} />
        <Stack.Screen name="PackRequest" component={PackRequestModal} />
        <Stack.Screen name="RatingPrompt" component={RatingPromptModal} />
        <Stack.Screen name="EnterShareCode" component={EnterShareCodeModal} />
        <Stack.Screen name="SharedPackPreview" component={SharedPackPreviewModal} />
        <Stack.Screen name="RedeemCode" component={RedeemCodeModal} />
      </Stack.Group>
    </Stack.Navigator>
  );
};
