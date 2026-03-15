import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, Animated, NativeModules } from 'react-native';
import Constants from 'expo-constants';
import { Icon } from '../ui/Icon';
import { ralewayStyle } from '../../theme/typography';

const VOLUME_THRESHOLD = 0.2;
const FADE_DURATION = 400;

interface VolumeWarningBannerProps {
  onDismiss: () => void;
  onVisibilityChange?: (visible: boolean) => void;
}

export const VolumeWarningBanner: React.FC<VolumeWarningBannerProps> = ({
  onDismiss,
  onVisibilityChange,
}) => {
  const [showBanner, setShowBanner] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const dismissedRef = useRef(false);

  const fadeIn = useCallback(() => {
    setShowBanner(true);
    onVisibilityChange?.(true);
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: FADE_DURATION,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim, onVisibilityChange]);

  const fadeOut = useCallback(() => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: FADE_DURATION,
      useNativeDriver: true,
    }).start(() => {
      setShowBanner(false);
      onVisibilityChange?.(false);
      onDismiss();
    });
  }, [fadeAnim, onVisibilityChange, onDismiss]);

  useEffect(() => {
    let removeListener: (() => void) | undefined;

    const init = async () => {
      // Simulator reports volume as 0 (no hardware) — skip to avoid permanent banner
      if (!Constants.isDevice) return;

      // Check native module exists before requiring — prevents ERROR log from native bridge
      if (!NativeModules.VolumeManagerModule && !NativeModules.VolumeManager) {
        return; // Native module not linked — skip silently
      }

      let VolumeManager: any;
      try {
        VolumeManager = require('react-native-volume-manager').VolumeManager;
      } catch {
        return; // JS package not available — skip entirely
      }
      try {
        // Check initial volume
        const result = await VolumeManager.getVolume();
        const vol = typeof result === 'number' ? result : result?.volume ?? 1;
        if (vol < VOLUME_THRESHOLD) {
          fadeIn();
        }

        // Subscribe to volume changes
        const listener = VolumeManager.addVolumeListener((data: { volume: number }) => {
          if (data.volume >= VOLUME_THRESHOLD) {
            if (!dismissedRef.current) {
              dismissedRef.current = true;
              fadeOut();
            }
          } else {
            if (dismissedRef.current) {
              dismissedRef.current = false;
              fadeIn();
            }
          }
        });

        removeListener = () => listener?.remove?.();
      } catch {
        // Native module not available (Expo Go) — skip volume check
      }
    };

    init();

    return () => {
      removeListener?.();
    };
  }, [fadeIn, fadeOut]);

  if (!showBanner) return null;

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
      <View style={styles.banner}>
        <Icon name="volume" size={22} color="#7A6F5A" />
        <Text style={styles.text}>TURN UP YOUR VOLUME!</Text>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5CDA7',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 16,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 4,
  },
  text: {
    fontSize: 16,
    color: '#7A6F5A',
    ...ralewayStyle('600'),
    letterSpacing: 0.5,
  },
});
