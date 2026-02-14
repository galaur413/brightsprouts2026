import * as Speech from 'expo-speech';
import type { SupportedLanguage } from '../../types';

const phraseTemplates: Record<SupportedLanguage, string> = {
  en: 'Where is the {label}?',
  es: 'Donde esta el {label}?',
  pt: 'Onde esta o {label}?',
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

export const speak = (label: string, language: SupportedLanguage): void => {
  const template = phraseTemplates[language];
  const text = template.replace('{label}', label);
  const langCode = languageCodes[language];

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
