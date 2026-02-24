import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Pressable, StyleSheet, Animated } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Icon } from '../ui/Icon';
import { Typography } from '../ui/Typography';
import { colors, spacing, borderRadius } from '../../theme';
import { audioRecorder, audioPlayer } from '../../services/media';

const MAX_RECORD_SECONDS = 3;

interface AudioRecordButtonProps {
  audioUri: string | null;
  onRecordingComplete: (uri: string) => void;
  onClear: () => void;
}

type RecordState = 'idle' | 'recording' | 'has-recording';

export const AudioRecordButton: React.FC<AudioRecordButtonProps> = ({
  audioUri,
  onRecordingComplete,
  onClear,
}) => {
  const [recordState, setRecordState] = useState<RecordState>(
    audioUri ? 'has-recording' : 'idle',
  );
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [isPlayingBack, setIsPlayingBack] = useState(false);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const maxTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isRecordingRef = useRef(false);
  const pendingStopRef = useRef(false);

  useEffect(() => {
    setRecordState(audioUri ? 'has-recording' : 'idle');
  }, [audioUri]);

  // Pre-request microphone permission on mount so first tap is instant
  useEffect(() => {
    audioRecorder.getRecordingPermission().catch(() => {});
  }, []);

  useEffect(() => {
    if (recordState === 'recording') {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.15,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
        ]),
      );
      pulse.start();

      setRecordingDuration(0);
      timerRef.current = setInterval(() => {
        setRecordingDuration((prev) => prev + 1);
      }, 1000);

      return () => {
        pulse.stop();
        pulseAnim.setValue(1);
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
      };
    }
    return undefined;
  }, [recordState, pulseAnim]);

  const stopRecording = useCallback(async () => {
    if (!isRecordingRef.current) return;
    isRecordingRef.current = false;
    if (maxTimerRef.current) {
      clearTimeout(maxTimerRef.current);
      maxTimerRef.current = null;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    try {
      const result = await audioRecorder.stopRecording();
      setRecordState('has-recording');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      onRecordingComplete(result.uri);
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setRecordState('idle');
    }
  }, [onRecordingComplete]);

  const startRecording = useCallback(async () => {
    if (isRecordingRef.current) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    isRecordingRef.current = true;
    pendingStopRef.current = false;
    setRecordState('recording');
    try {
      await audioRecorder.startRecording();
      // If finger lifted during createAsync, stop immediately
      if (pendingStopRef.current) {
        pendingStopRef.current = false;
        stopRecording();
        return;
      }
      // Auto-stop after max duration
      maxTimerRef.current = setTimeout(() => {
        stopRecording();
      }, MAX_RECORD_SECONDS * 1000);
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      isRecordingRef.current = false;
      pendingStopRef.current = false;
      setRecordState('idle');
    }
  }, [stopRecording]);

  const handlePressOut = useCallback(() => {
    if (recordState !== 'recording' && !isRecordingRef.current) return;
    // If startRecording's await hasn't resolved yet, flag for deferred stop
    if (isRecordingRef.current && !maxTimerRef.current) {
      pendingStopRef.current = true;
      return;
    }
    stopRecording();
  }, [recordState, stopRecording]);

  const handlePlayback = useCallback(async () => {
    if (!audioUri) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    if (isPlayingBack) {
      await audioPlayer.stopSound();
      setIsPlayingBack(false);
    } else {
      setIsPlayingBack(true);
      try {
        await audioPlayer.playSound(audioUri, () => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          setIsPlayingBack(false);
        });
      } catch {
        setIsPlayingBack(false);
      }
    }
  }, [audioUri, isPlayingBack]);

  const handleReRecord = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    await audioPlayer.stopSound();
    setIsPlayingBack(false);
    onClear();
    setRecordState('idle');
  }, [onClear]);

  const formatDuration = (seconds: number): string => {
    const s = seconds % 60;
    return `0:${s.toString().padStart(2, '0')}`;
  };

  // Single Pressable for idle + recording states so finger-up always fires onPressOut
  if (recordState !== 'has-recording') {
    const isRecording = recordState === 'recording';
    return (
      <View style={styles.container}>
        <View style={styles.buttonArea}>
          <Animated.View
            style={[
              styles.buttonOuter,
              {
                backgroundColor: isRecording ? colors.error : colors.primary,
                transform: [{ scale: isRecording ? pulseAnim : 1 }],
              },
            ]}
          >
            <Pressable
              onPressIn={isRecording ? undefined : startRecording}
              onPressOut={handlePressOut}
              hitSlop={20}
              pressRetentionOffset={{ top: 50, bottom: 50, left: 50, right: 50 }}
              style={styles.button}
              accessibilityLabel={isRecording ? 'Release to stop recording' : 'Hold to record'}
              accessibilityRole="button"
            >
              <Icon
                name={isRecording ? 'stop' : 'mic'}
                size={isRecording ? 28 : 30}
                color={colors.textOnPrimary}
              />
            </Pressable>
          </Animated.View>
          <View style={styles.rightInfo}>
            {isRecording ? (
              <Typography variant="bodyBold" color={colors.error}>
                {formatDuration(recordingDuration)}
              </Typography>
            ) : (
              <Typography variant="caption" color={colors.textLight}>
                Hold to record{'\n'}(max {MAX_RECORD_SECONDS}s)
              </Typography>
            )}
          </View>
        </View>
      </View>
    );
  }

  // has-recording
  return (
    <View style={styles.container}>
      <View style={styles.buttonArea}>
        <View
          style={[
            styles.buttonOuter,
            { backgroundColor: isPlayingBack ? '#6BA89E' : colors.accent },
          ]}
        >
          <Pressable
            onPress={handlePlayback}
            style={styles.button}
            accessibilityLabel={isPlayingBack ? 'Stop playback' : 'Play recording'}
            accessibilityRole="button"
          >
            <Icon
              name={isPlayingBack ? 'stop' : 'play'}
              size={28}
              color={colors.textOnPrimary}
            />
          </Pressable>
        </View>
        <View style={styles.rightInfo}>
          <View style={styles.hasRecordingInfo}>
            {isPlayingBack && (
              <Typography
                variant="caption"
                color="#6BA89E"
                style={styles.playingLabel}
              >
                PLAYING...
              </Typography>
            )}
            <Pressable
              onPress={handleReRecord}
              style={styles.reRecordButton}
              accessibilityLabel="Re-record audio"
              accessibilityRole="button"
            >
              <Icon name="mic" size={16} color={colors.textSecondary} />
              <Typography
                variant="caption"
                color={colors.textSecondary}
                style={styles.reRecordText}
              >
                Re-record
              </Typography>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
};

const BUTTON_SIZE = 72;

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  buttonArea: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: BUTTON_SIZE,
  },
  buttonOuter: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  button: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rightInfo: {
    marginLeft: spacing.md,
    minWidth: 90,
    justifyContent: 'center',
  },
  reRecordButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.borderLight,
  },
  reRecordText: {
    marginLeft: spacing.xs,
  },
  hasRecordingInfo: {
    gap: 6,
  },
  playingLabel: {
    letterSpacing: 1,
  },
});
