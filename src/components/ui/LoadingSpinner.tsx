import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';
import { colors } from '../../theme';

type SpinnerSize = 'sm' | 'md' | 'lg';

interface LoadingSpinnerProps {
  size?: SpinnerSize;
  color?: string;
  accessibilityLabel?: string;
  testID?: string;
}

const sizeMap: Record<SpinnerSize, number> = {
  sm: 20,
  md: 36,
  lg: 56,
};

const borderWidthMap: Record<SpinnerSize, number> = {
  sm: 2,
  md: 3,
  lg: 4,
};

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'md',
  color = colors.primary,
  accessibilityLabel = 'Loading',
  testID,
}) => {
  const spinAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.timing(spinAnim, {
        toValue: 1,
        duration: 900,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    animation.start();
    return () => animation.stop();
  }, [spinAnim]);

  const dimension = sizeMap[size];
  const borderWidth = borderWidthMap[size];
  const spin = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View
      style={styles.container}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="progressbar"
      testID={testID}
    >
      <Animated.View
        style={[
          styles.spinner,
          {
            width: dimension,
            height: dimension,
            borderWidth,
            borderColor: colors.borderLight,
            borderTopColor: color,
            borderRadius: dimension / 2,
            transform: [{ rotate: spin }],
          },
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  spinner: {
    // Dynamic styles applied inline
  },
});
