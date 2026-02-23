import {
  AudioModule,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  IOSOutputFormat,
  AudioQuality,
} from 'expo-audio';
import type { RecordingOptions } from 'expo-audio';
import * as FileSystem from 'expo-file-system/legacy';

const RECORDINGS_DIR = `${FileSystem.documentDirectory}recordings/`;

interface RecordingResult {
  uri: string;
  duration: number;
}

let currentRecorder: InstanceType<typeof AudioModule.AudioRecorder> | null = null;
let autoStopTimer: ReturnType<typeof setTimeout> | null = null;
let recorderReadyPromise: Promise<void> | null = null;

const MAX_DURATION_MS = 10000;

const RECORDING_OPTIONS: RecordingOptions = {
  extension: '.aac',
  sampleRate: 44100,
  numberOfChannels: 1,
  bitRate: 128000,
  android: {
    extension: '.aac',
    outputFormat: 'aac_adts',
    audioEncoder: 'aac',
    sampleRate: 44100,
  },
  ios: {
    extension: '.aac',
    outputFormat: IOSOutputFormat.MPEG4AAC,
    audioQuality: AudioQuality.HIGH,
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
  const { status } = await requestRecordingPermissionsAsync();
  return status === 'granted';
};

export const startRecording = async (): Promise<void> => {
  // Create a promise that stopRecording can await to ensure recorder is ready
  let resolveReady: () => void;
  recorderReadyPromise = new Promise<void>((resolve) => {
    resolveReady = resolve;
  });

  try {
    const hasPermission = await getRecordingPermission();
    if (!hasPermission) {
      throw new Error('Microphone permission not granted');
    }

    // Stop any existing recording
    if (currentRecorder) {
      try {
        await currentRecorder.stop();
      } catch {
        // Ignore errors from stopping a stale recording
      }
      currentRecorder = null;
    }

    await setAudioModeAsync({
      allowsRecording: true,
      playsInSilentMode: true,
    });

    const recorder = new AudioModule.AudioRecorder(RECORDING_OPTIONS);
    await recorder.prepareToRecordAsync();
    recorder.record();
    currentRecorder = recorder;

    resolveReady!();

    // Auto-stop after max duration
    autoStopTimer = setTimeout(async () => {
      if (currentRecorder) {
        try {
          await stopRecording();
        } catch {
          // Ignore auto-stop errors
        }
      }
    }, MAX_DURATION_MS);
  } catch (err) {
    recorderReadyPromise = null;
    resolveReady!();
    throw err;
  }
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
  // Wait for startRecording to finish preparing the recorder
  if (recorderReadyPromise) {
    await recorderReadyPromise;
    recorderReadyPromise = null;
  }

  if (autoStopTimer) {
    clearTimeout(autoStopTimer);
    autoStopTimer = null;
  }

  if (!currentRecorder) {
    throw new Error('No recording in progress');
  }

  const recorder = currentRecorder;
  currentRecorder = null;

  // Get duration before stopping
  const status = recorder.getStatus();
  const duration = status.durationMillis ?? 0;

  await recorder.stop();

  await setAudioModeAsync({
    allowsRecording: false,
    playsInSilentMode: true,
  });

  const tempUri = recorder.uri;
  if (!tempUri) {
    throw new Error('Recording URI not available');
  }

  // Try to copy from temp dir to permanent Documents dir so the file
  // survives app restarts and iOS/Android temp-file cleanup.
  // Fall back to temp URI if the copy fails — recording still works
  // short-term, just won't persist across app restarts.
  let finalUri = tempUri;
  try {
    finalUri = await copyToPermanentStorage(tempUri);
  } catch {
    // Copy failed — use temp URI as fallback
  }

  return { uri: finalUri, duration };
};

export const isRecording = (): boolean => {
  return currentRecorder !== null;
};
