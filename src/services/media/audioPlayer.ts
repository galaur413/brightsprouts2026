import { Audio } from 'expo-av';

let currentSound: Audio.Sound | null = null;
let playing = false;

export const playSound = async (
  source: string | number,
  onFinish?: () => void,
): Promise<void> => {
  // Stop and unload any currently playing sound
  await stopSound();

  await Audio.setAudioModeAsync({
    allowsRecordingIOS: false,
    playsInSilentModeIOS: true,
  });

  const { sound } = await Audio.Sound.createAsync(
    typeof source === 'number' ? source : { uri: source },
    { shouldPlay: true },
    (status) => {
      if (status.isLoaded && status.didJustFinish) {
        playing = false;
        sound.unloadAsync().catch(() => {});
        if (currentSound === sound) {
          currentSound = null;
        }
        onFinish?.();
      }
    },
  );

  currentSound = sound;
  playing = true;
};

export const stopSound = async (): Promise<void> => {
  if (currentSound) {
    try {
      await currentSound.stopAsync();
      await currentSound.unloadAsync();
    } catch {
      // Ignore errors when stopping/unloading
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
