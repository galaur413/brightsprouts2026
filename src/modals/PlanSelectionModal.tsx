import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { colors } from '../theme';
import type { RootScreenProps } from '../navigation/types';

export const PlanSelectionModal: React.FC<
  RootScreenProps<'PlanSelection'>
> = ({ navigation }) => {
  useEffect(() => {
    navigation.replace('StartTrial', {});
  }, [navigation]);

  return <View style={styles.container} />;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
