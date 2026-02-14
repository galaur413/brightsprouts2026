import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import * as Haptics from 'expo-haptics';
import { Icon } from '../ui/Icon';
import { colors } from '../../theme';
import type { BallConfig } from '../../engine/types';
import type { BallPosition } from '../../engine/types';

const FORCE_SCALE = 0.002;
const MAX_FORCE = 0.6;

interface BallProps {
  config: BallConfig;
  position: BallPosition;
  isLocked: boolean;
  onTap: (config: BallConfig) => void;
  onSwipe: (id: string, force: { x: number; y: number }) => void;
}

export const Ball: React.FC<BallProps> = ({
  config,
  position,
  isLocked,
  onTap,
  onSwipe,
}) => {
  const diameter = config.radius * 2;

  const tapGesture = useMemo(
    () =>
      Gesture.Tap()
        .runOnJS(true)
        .onEnd(() => {
          onTap(config);
        }),
    [config, onTap],
  );

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .runOnJS(true)
        .minDistance(5)
        .onEnd((event) => {
          const rawX = event.velocityX * FORCE_SCALE;
          const rawY = event.velocityY * FORCE_SCALE;
          const forceX = Math.max(-MAX_FORCE, Math.min(MAX_FORCE, rawX));
          const forceY = Math.max(-MAX_FORCE, Math.min(MAX_FORCE, rawY));
          onSwipe(config.id, { x: forceX, y: forceY });

          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
            () => {},
          );
        }),
    [config.id, onSwipe],
  );

  const gesture = useMemo(
    () => Gesture.Race(tapGesture, panGesture),
    [tapGesture, panGesture],
  );

  return (
    <GestureDetector gesture={gesture}>
      <View
        style={[
          styles.ball,
          {
            width: diameter,
            height: diameter,
            borderRadius: config.radius,
            backgroundColor: config.color,
            transform: [
              { translateX: position.x - config.radius },
              { translateY: position.y - config.radius },
            ],
          },
        ]}
        accessibilityLabel={config.label}
        accessibilityRole="button"
      >
        {isLocked && (
          <View style={styles.lockOverlay}>
            <Icon
              name="lock"
              size={Math.max(16, config.radius * 0.5)}
              color={colors.textOnPrimary}
            />
          </View>
        )}
      </View>
    </GestureDetector>
  );
};

const styles = StyleSheet.create({
  ball: {
    position: 'absolute',
    top: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  lockOverlay: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 9999,
    backgroundColor: colors.lockedOverlay,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
