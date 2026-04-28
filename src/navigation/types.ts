import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { NavigatorScreenParams } from '@react-navigation/native';

// Root stack — includes main flows and modals
export type RootStackParamList = {
  Loading: undefined;
  Main: NavigatorScreenParams<MainStackParamList>;
  // Modals
  LanguageSelection: undefined;
  StartTrial: { feature?: string };
  PlanSelection: undefined;
  Confirmation: { title: string; message: string; onConfirm: () => void };
  Feedback: { initialRating?: number } | undefined;
  PackRequest: undefined;
  RatingPrompt: undefined;
  EnterShareCode: undefined;
  SharedPackPreview: { shareCode: string };
  RedeemCode: undefined;
};

// Main stack
export type MainStackParamList = {
  MainScreen: undefined;
  GamePlay: { gameId: string; packType: 'bundled' | 'custom' };
  AgeVerification: {
    destination: 'ParentControls' | 'CreateGame' | 'StartTrial';
    feature?: string;
  };
  ParentControls: undefined;
  MyGames: undefined;
  CreateGame: undefined;
  EditGame: { gameId: string };
  AddImageVoiceCue: { gameId: string };
};

// Screen props helpers
export type RootScreenProps<T extends keyof RootStackParamList> = NativeStackScreenProps<
  RootStackParamList,
  T
>;

export type MainScreenProps<T extends keyof MainStackParamList> = NativeStackScreenProps<
  MainStackParamList,
  T
>;
