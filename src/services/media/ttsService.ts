import * as Speech from 'expo-speech';
import type { SupportedLanguage } from '../../types';
import { TILE_AUDIO } from '../../assets/tileAudio';
import * as audioPlayer from './audioPlayer';

const phraseTemplates: Record<SupportedLanguage, string> = {
  en: 'Where is the {label}?',
  es: '¿Dónde está el {label}?',
  pt: 'Onde está o {label}?',
  de: 'Wo ist der {label}?',
  zh: '{label}在哪里?',
};

const languageCodes: Record<SupportedLanguage, string> = {
  en: 'en-US',
  es: 'es-ES',
  pt: 'pt-BR',
  de: 'de-DE',
  zh: 'zh-CN',
};

export const speak = async (
  label: string,
  language: SupportedLanguage,
  packId?: string,
  labelOnly?: boolean,
): Promise<void> => {
  // Check for bundled audio first (pre-generated Nova voice clips)
  if (packId) {
    const audioSource = TILE_AUDIO[packId]?.[language]?.[label];
    if (audioSource) {
      try {
        await audioPlayer.playSound(audioSource);
        return;
      } catch {
        // Fall through to system TTS
      }
    }
  }

  // System TTS fallback
  const template = phraseTemplates[language];
  const labelOnlyPacks = new Set([
    'numbers-basic', 'numbers-full',
    'alphabet-basic', 'alphabet-a-i', 'alphabet-j-r', 'alphabet-s-z',
  ]);
  const alphabetPacks = new Set([
    'alphabet-basic', 'alphabet-a-i', 'alphabet-j-r', 'alphabet-s-z',
  ]);
  const letterPhonetics: Record<string, string> = {
    A: 'A.', B: 'bee', C: 'see', D: 'dee', E: 'ee',
    F: 'eff', G: 'gee', H: 'aitch', I: 'eye',
    J: 'jay', K: 'kay', L: 'ell', M: 'em', N: 'en',
    O: 'oh', P: 'pee', Q: 'cue', R: 'are',
    S: 'ess', T: 'tee', U: 'you', V: 'vee',
    W: 'double you', X: 'ex', Y: 'why', Z: 'zee',
  };
  const isAlphabet = packId && alphabetPacks.has(packId);
  const text = labelOnly
    ? label
    : packId && labelOnlyPacks.has(packId)
      ? (isAlphabet ? (letterPhonetics[label] || label) : label)
      : template.replace('{label}', label);
  const langCode = isAlphabet ? 'en-US' : languageCodes[language];

  Speech.speak(text, {
    language: langCode,
    rate: 0.85,
    pitch: 1.1,
  });
};

export const stop = (): void => {
  Speech.stop();
};

export const isSpeaking = async (): Promise<boolean> => {
  return Speech.isSpeakingAsync();
};
