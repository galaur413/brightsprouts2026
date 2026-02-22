import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import type { AudioPlayer } from 'expo-audio';

let currentPlayer: AudioPlayer | null = null;
let playing = false;

export const playSound = async (
  source: string | number,
  onFinish?: () => void,
): Promise<void> => {
  // Stop and remove any currently playing sound
  await stopSound();

  await setAudioModeAsync({
    allowsRecording: false,
    playsInSilentMode: true,
  });

  const audioSource = typeof source === 'number' ? source : { uri: source };
  const player = createAudioPlayer(audioSource);

  player.addListener('playbackStatusUpdate', (status) => {
    if (status.didJustFinish) {
      playing = false;
      player.remove();
      if (currentPlayer === player) {
        currentPlayer = null;
      }
      onFinish?.();
    }
  });

  currentPlayer = player;
  playing = true;
  player.play();
};

export const stopSound = async (): Promise<void> => {
  if (currentPlayer) {
    try {
      currentPlayer.remove();
    } catch {
      // Ignore errors when removing
    }
    currentPlayer = null;
    playing = false;
  }
};

export const isPlaying = (): boolean => {
  return playing;
};

export const cleanup = async (): Promise<void> => {
  await stopSound();
};
