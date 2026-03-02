import React, { useState, useCallback } from 'react';
import { View, StyleSheet } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { Ball } from './Ball';
import { usePhysicsEngine } from '../../hooks/usePhysicsEngine';
import { colors } from '../../theme';
import type { BallConfig } from '../../engine/types';

interface PhysicsCanvasProps {
  balls: BallConfig[];
  onBallTap: (ball: BallConfig) => void;
  subscriptionStatus: string;
}

export const PhysicsCanvas: React.FC<PhysicsCanvasProps> = ({
  balls,
  onBallTap,
  subscriptionStatus,
}) => {
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  const isFocused = useIsFocused();

  const { ballPositions, applyForce, isReady } = usePhysicsEngine({
    containerSize,
    balls,
    isFocused,
  });

  const handleLayout = useCallback(
    (event: { nativeEvent: { layout: { width: number; height: number } } }) => {
      const { width, height } = event.nativeEvent.layout;
      setContainerSize((prev) => {
        if (prev.width === width && prev.height === height) return prev;
        return { width, height };
      });
    },
    [],
  );

  const handleSwipe = useCallback(
    (id: string, force: { x: number; y: number }) => {
      applyForce(id, force);
    },
    [applyForce],
  );

  return (
    <View
      style={styles.container}
      onLayout={handleLayout}
      collapsable={false}
    >
      {isReady &&
        ballPositions.map((position) => {
          const config = balls.find((b) => b.id === position.id);
          if (!config) return null;

          return (
            <Ball
              key={config.id}
              config={config}
              position={position}
              isLocked={config.isPremium && subscriptionStatus === 'free'}
              onTap={onBallTap}
              onSwipe={handleSwipe}
            />
          );
        })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    overflow: 'hidden',
  },
});
