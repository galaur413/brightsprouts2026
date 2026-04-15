import type { LinkingOptions } from '@react-navigation/native';
import type { RootStackParamList } from './types';

export const linking: LinkingOptions<RootStackParamList> = {
  prefixes: [
    'https://brightsproutsapp.com',
    'https://www.brightsproutsapp.com',
    'brightsprouts://',
  ],
  config: {
    screens: {
      Loading: 'loading',
      Main: {
        screens: {
          MainScreen: '',
        },
      },
      SharedPackPreview: {
        path: 'share/:shareCode',
        parse: {
          shareCode: (value) => value.trim().toUpperCase(),
        },
      },
    },
  },
};
