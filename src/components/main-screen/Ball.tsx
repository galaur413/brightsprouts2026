import React, { useMemo } from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { Image } from 'expo-image';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import * as Haptics from 'expo-haptics';
import { Icon } from '../ui/Icon';
import { colors } from '../../theme';
import { tabletScale } from '../../utils/scaling';
import type { BallConfig, BallPosition } from '../../engine/types';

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

  const hasIcon = config.iconImage != null;
  // Custom balls render a smaller inner circle so they visually match
  // bundled icon balls (whose PNGs have inherent padding around the icon)
  const innerSize = Math.round(diameter * 0.8);

  return (
    <GestureDetector gesture={gesture}>
      <View
        style={[
          styles.ball,
          {
            width: diameter,
            height: diameter,
            borderRadius: config.radius,
            transform: [
              { translateX: position.x - config.radius },
              { translateY: position.y - config.radius },
            ],
          },
        ]}
        accessibilityLabel={config.label}
        accessibilityRole="button"
      >
        {config.isCreateBall ? (
          <View
            style={{
              width: innerSize,
              height: innerSize,
              borderRadius: innerSize / 2,
              backgroundColor: '#FBE685',
              borderWidth: 2,
              borderStyle: 'dashed',
              borderColor: '#C5B060',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name="plus" size={28} color="#7A6F5A" />
          </View>
        ) : hasIcon ? (
          <Image
            source={config.iconImage}
            style={{
              width: config.iconScale ? diameter * config.iconScale : diameter,
              height: config.iconScale ? diameter * config.iconScale : diameter,
              borderRadius: config.radius,
            }}
            contentFit="cover"
          />
        ) : config.imageUrl ? (
          <View
            style={{
              width: innerSize,
              height: innerSize,
              borderRadius: innerSize / 2,
              overflow: 'hidden',
            }}
          >
            <Image
              source={{ uri: config.imageUrl }}
              style={{
                width: innerSize,
                height: innerSize,
                borderRadius: innerSize / 2,
              }}
              contentFit="cover"
            />
            <View
              style={{
                ...StyleSheet.absoluteFillObject,
                borderRadius: innerSize / 2,
                backgroundColor: config.color,
                opacity: 0.4,
              }}
            />
          </View>
        ) : (
          <View
            style={{
              width: innerSize,
              height: innerSize,
              borderRadius: innerSize / 2,
              backgroundColor: config.color,
            }}
          />
        )}
        {isLocked && (
          <View style={styles.lockBadge}>
            <Icon
              name="lock"
              size={tabletScale(14)}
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
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
      },
      android: {
        // Skip elevation — creates harsh grey outline on Android
      },
    }),
  },
  lockBadge: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    width: tabletScale(22),
    height: tabletScale(22),
    borderRadius: tabletScale(11),
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
