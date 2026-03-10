import { Audio } from 'expo-av';
import type { AVPlaybackStatus } from 'expo-av';

let currentSound: Audio.Sound | null = null;
let playing = false;

export const playSound = async (
  source: string | number,
  onFinish?: () => void,
): Promise<void> => {
  // Stop and remove any currently playing sound
  await stopSound();

  await Audio.setAudioModeAsync({
    allowsRecordingIOS: false,
    playsInSilentModeIOS: true,
    shouldDuckAndroid: true,
    staysActiveInBackground: false,
    playThroughEarpieceAndroid: false,
  });

  const audioSource = typeof source === 'number' ? source : { uri: source };
  try {
    const { sound } = await Audio.Sound.createAsync(audioSource);

    sound.setOnPlaybackStatusUpdate((status: AVPlaybackStatus) => {
      if (status.isLoaded && status.didJustFinish) {
        playing = false;
        sound.unloadAsync().catch(() => {});
        if (currentSound === sound) {
          currentSound = null;
        }
        onFinish?.();
      }
    });

    currentSound = sound;
    playing = true;
    await sound.playAsync();
  } catch (e) {
    console.warn('[AudioPlayer] playback failed:', e);
    throw e;
  }
};

export const stopSound = async (): Promise<void> => {
  if (currentSound) {
    try {
      await currentSound.unloadAsync();
    } catch {
      // Ignore errors when unloading
    }
    currentSound = null;
    playing = false;
  }
};

export const isPlaying = (): boolean => {
  return playing;
};

export const cleanup = async (): Promise<void> => {
  await stopSound();
};
