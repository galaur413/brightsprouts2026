import { Dimensions } from 'react-native';

const { width } = Dimensions.get('window');

export const isTablet = width >= 768;

export const tabletScale = (base: number): number =>
  Math.round(base * (isTablet ? 1.4 : 1));
