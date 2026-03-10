import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system/legacy';

const RECORDINGS_DIR = `${FileSystem.documentDirectory}recordings/`;

interface RecordingResult {
  uri: string;
  duration: number;
}

let currentRecording: Audio.Recording | null = null;
let autoStopTimer: ReturnType<typeof setTimeout> | null = null;
const MAX_DURATION_MS = 10000;

const RECORDING_OPTIONS: Audio.RecordingOptions = {
  isMeteringEnabled: false,
  android: {
    extension: '.aac',
    outputFormat: Audio.AndroidOutputFormat.AAC_ADTS,
    audioEncoder: Audio.AndroidAudioEncoder.AAC,
    sampleRate: 44100,
    numberOfChannels: 1,
    bitRate: 128000,
  },
  ios: {
    extension: '.aac',
    outputFormat: Audio.IOSOutputFormat.MPEG4AAC,
    audioQuality: Audio.IOSAudioQuality.HIGH,
    sampleRate: 44100,
    numberOfChannels: 1,
    bitRate: 128000,
    linearPCMBitDepth: 16,
    linearPCMIsBigEndian: false,
    linearPCMIsFloat: false,
  },
  web: {
    mimeType: 'audio/webm',
    bitsPerSecond: 128000,
  },
};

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
    shouldDuckAndroid: true,
    staysActiveInBackground: false,
    playThroughEarpieceAndroid: false,
  });

  // Single atomic call — creates, prepares, and starts recording
  const { recording } = await Audio.Recording.createAsync(RECORDING_OPTIONS);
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

const ensureRecordingsDir = async (): Promise<void> => {
  const dirInfo = await FileSystem.getInfoAsync(RECORDINGS_DIR);
  if (!dirInfo.exists) {
    await FileSystem.makeDirectoryAsync(RECORDINGS_DIR, { intermediates: true });
  }
};

const copyToPermanentStorage = async (tempUri: string): Promise<string> => {
  await ensureRecordingsDir();
  const filename = `recording-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.aac`;
  const permanentUri = RECORDINGS_DIR + filename;
  await FileSystem.copyAsync({ from: tempUri, to: permanentUri });
  return permanentUri;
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
    shouldDuckAndroid: true,
    staysActiveInBackground: false,
    playThroughEarpieceAndroid: false,
  });

  // Get duration after stop
  const status = await recording.getStatusAsync();
  const duration = status.durationMillis ?? 0;

  const tempUri = recording.getURI();
  if (!tempUri) {
    throw new Error('Recording URI not available');
  }

  // Copy from temp dir to permanent Documents dir so the file
  // survives app restarts and iOS/Android temp-file cleanup.
  // Fall back to temp URI if the copy fails.
  let finalUri = tempUri;
  try {
    finalUri = await copyToPermanentStorage(tempUri);
  } catch {
    // Copy failed — use temp URI as fallback
  }

  return { uri: finalUri, duration };
};

export const isRecording = (): boolean => {
  return currentRecording !== null;
};
