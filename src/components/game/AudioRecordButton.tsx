import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Pressable, StyleSheet, Animated } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Icon } from '../ui/Icon';
import { Typography } from '../ui/Typography';
import { colors, spacing, borderRadius } from '../../theme';
import { audioRecorder, audioPlayer } from '../../services/media';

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

  useEffect(() => {
    setRecordState(audioUri ? 'has-recording' : 'idle');
  }, [audioUri]);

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

  const handlePress = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    if (recordState === 'idle') {
      try {
        await audioRecorder.startRecording();
        setRecordState('recording');
      } catch {
        // Permission denied or recording error
      }
    } else if (recordState === 'recording') {
      try {
        const result = await audioRecorder.stopRecording();
        setRecordState('has-recording');
        onRecordingComplete(result.uri);
      } catch {
        setRecordState('idle');
      }
    } else if (recordState === 'has-recording' && audioUri) {
      if (isPlayingBack) {
        await audioPlayer.stopSound();
        setIsPlayingBack(false);
      } else {
        setIsPlayingBack(true);
        try {
          await audioPlayer.playSound(audioUri);
        } catch {
          // Playback error
        }
        setIsPlayingBack(false);
      }
    }
  }, [recordState, audioUri, isPlayingBack, onRecordingComplete]);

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

  const getButtonColor = (): string => {
    if (recordState === 'recording') return colors.error;
    if (recordState === 'has-recording') return colors.accent;
    return colors.primary;
  };

  const getIconName = (): 'mic' | 'stop' | 'play' => {
    if (recordState === 'recording') return 'stop';
    if (recordState === 'has-recording') return isPlayingBack ? 'stop' : 'play';
    return 'mic';
  };

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Animated.View
          style={[
            styles.buttonOuter,
            {
              backgroundColor: getButtonColor(),
              transform: [{ scale: pulseAnim }],
            },
          ]}
        >
          <Pressable
            onPress={handlePress}
            style={styles.button}
            accessibilityLabel={
              recordState === 'idle'
                ? 'Start recording'
                : recordState === 'recording'
                  ? 'Stop recording'
                  : 'Play recording'
            }
            accessibilityRole="button"
          >
            <Icon
              name={getIconName()}
              size={24}
              color={colors.textOnPrimary}
            />
          </Pressable>
        </Animated.View>

        {recordState === 'recording' && (
          <Typography
            variant="bodyBold"
            color={colors.error}
            style={styles.duration}
          >
            {formatDuration(recordingDuration)}
          </Typography>
        )}

        {recordState === 'has-recording' && (
          <Pressable
            onPress={handleReRecord}
            style={styles.reRecordButton}
            accessibilityLabel="Re-record audio"
            accessibilityRole="button"
          >
            <Icon name="mic" size={18} color={colors.textSecondary} />
            <Typography
              variant="caption"
              color={colors.textSecondary}
              style={styles.reRecordText}
            >
              Re-record
            </Typography>
          </Pressable>
        )}
      </View>

      {recordState === 'idle' && (
        <Typography
          variant="caption"
          color={colors.textLight}
          style={styles.hint}
        >
          Tap to record (max 10s)
        </Typography>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  buttonOuter: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.full,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  button: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  duration: {
    marginLeft: spacing.md,
  },
  reRecordButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: spacing.md,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.borderLight,
  },
  reRecordText: {
    marginLeft: spacing.xs,
  },
  hint: {
    marginTop: spacing.xs,
  },
});
