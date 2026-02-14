import { Audio } from 'expo-av';

interface RecordingResult {
  uri: string;
  duration: number;
}

let currentRecording: Audio.Recording | null = null;
let autoStopTimer: ReturnType<typeof setTimeout> | null = null;

const MAX_DURATION_MS = 10000;

export const getRecordingPermission = async (): Promise<boolean> => {
  const { status } = await Audio.requestPermissionsAsync();
  return status === 'granted';
};

export const startRecording = async (): Promise<void> => {
  const hasPermission = await getRecordingPermission();
  if (!hasPermission) {
    throw new Error('Microphone permission not granted');
  }

  // Stop any existing recording
  if (currentRecording) {
    try {
      await currentRecording.stopAndUnloadAsync();
    } catch {
      // Ignore errors from stopping a stale recording
    }
    currentRecording = null;
  }

  await Audio.setAudioModeAsync({
    allowsRecordingIOS: true,
    playsInSilentModeIOS: true,
  });

  const recordingOptions: Audio.RecordingOptions = {
    ...Audio.RecordingOptionsPresets.HIGH_QUALITY,
    android: {
      ...Audio.RecordingOptionsPresets.HIGH_QUALITY.android,
      extension: '.aac',
      outputFormat: Audio.AndroidOutputFormat.AAC_ADTS,
      audioEncoder: Audio.AndroidAudioEncoder.AAC,
      sampleRate: 44100,
      numberOfChannels: 1,
      bitRate: 128000,
    },
    ios: {
      ...Audio.RecordingOptionsPresets.HIGH_QUALITY.ios,
      extension: '.aac',
      outputFormat: Audio.IOSOutputFormat.MPEG4AAC,
      audioQuality: Audio.IOSAudioQuality.HIGH,
      sampleRate: 44100,
      numberOfChannels: 1,
      bitRate: 128000,
    },
    web: {
      mimeType: 'audio/webm',
      bitsPerSecond: 128000,
    },
  };

  const { recording } = await Audio.Recording.createAsync(recordingOptions);
  currentRecording = recording;

  // Auto-stop after max duration
  autoStopTimer = setTimeout(async () => {
    if (currentRecording) {
      try {
        await stopRecording();
      } catch {
        // Ignore auto-stop errors
      }
    }
  }, MAX_DURATION_MS);
};

export const stopRecording = async (): Promise<RecordingResult> => {
  if (autoStopTimer) {
    clearTimeout(autoStopTimer);
    autoStopTimer = null;
  }

  if (!currentRecording) {
    throw new Error('No recording in progress');
  }

  const recording = currentRecording;
  currentRecording = null;

  await recording.stopAndUnloadAsync();

  await Audio.setAudioModeAsync({
    allowsRecordingIOS: false,
    playsInSilentModeIOS: true,
  });

  const uri = recording.getURI();
  if (!uri) {
    throw new Error('Recording URI not available');
  }

  const status = await recording.getStatusAsync();
  const duration = status.durationMillis ?? 0;

  return { uri, duration };
};

export const isRecording = (): boolean => {
  return currentRecording !== null;
};
