import { Platform } from 'react-native';
import * as Speech from 'expo-speech';
import { fetchGeminiVoiceAudio } from './api';
import { Language } from './types';

let currentWebAudio: any = null;

export function stopAllVoice() {
  if (Platform.OS === 'web' && currentWebAudio) {
    try {
      currentWebAudio.pause();
      currentWebAudio = null;
    } catch {
      // ignore
    }
  }
  Speech.stop();
}

// Plays real Gemini 3.8 Flash TTS voice from server/index.mjs when available,
// falling back gracefully to device expo-speech when offline or on native without cache.
export async function speakWithGemini(
  text: string,
  language: Language,
  onDone?: () => void
): Promise<'gemini-tts' | 'device-speech'> {
  stopAllVoice();

  const tts = await fetchGeminiVoiceAudio(text, language);
  if (tts.ok && tts.audioBase64 && Platform.OS === 'web' && typeof Audio !== 'undefined') {
    try {
      const audio = new Audio(`data:${tts.mimeType || 'audio/wav'};base64,${tts.audioBase64}`);
      currentWebAudio = audio;
      audio.onended = () => {
        currentWebAudio = null;
        onDone?.();
      };
      audio.onerror = () => {
        currentWebAudio = null;
        fallbackDeviceSpeech(text, language, onDone);
      };
      await audio.play();
      return 'gemini-tts';
    } catch {
      // fallback below
    }
  }

  fallbackDeviceSpeech(text, language, onDone);
  return 'device-speech';
}

function fallbackDeviceSpeech(text: string, language: Language, onDone?: () => void) {
  const locale = language === 'hi' ? 'hi-IN' : language === 'de' ? 'de-DE' : 'en-US';
  Speech.speak(text, {
    language: locale,
    rate: 0.94,
    onDone,
    onStopped: onDone,
    onError: onDone,
  });
}
