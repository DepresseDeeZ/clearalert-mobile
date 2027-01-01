import { Platform } from 'react-native';
import * as Speech from 'expo-speech';
import { fetchGeminiVoiceAudio } from './api';
import { Language } from './types';

let currentWebAudio: any = null;
const ttsCache = new Map<string, { mimeType: string; audioBase64: string }>();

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

export function prefetchGeminiVoice(text: string, language: Language) {
  if (Platform.OS !== 'web' || !text.trim()) return;
  const key = `${language}:${text.trim()}`;
  if (ttsCache.has(key)) return;
  fetchGeminiVoiceAudio(text, language)
    .then((res) => {
      if (res.ok && res.audioBase64) {
        ttsCache.set(key, {
          mimeType: res.mimeType || 'audio/wav',
          audioBase64: res.audioBase64,
        });
      }
    })
    .catch(() => {});
}

// Plays real Gemini 3.8 Flash TTS voice instantly when cached,
// falling back gracefully to device expo-speech when offline.
export async function speakWithGemini(
  text: string,
  language: Language,
  onDone?: () => void
): Promise<'gemini-tts' | 'device-speech'> {
  stopAllVoice();

  if (Platform.OS === 'web' && typeof Audio !== 'undefined') {
    const key = `${language}:${text.trim()}`;
    const playWav = async (mimeType: string, audioBase64: string) => {
      const audio = new Audio(`data:${mimeType};base64,${audioBase64}`);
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
    };

    const cached = ttsCache.get(key);
    if (cached) {
      try {
        await playWav(cached.mimeType, cached.audioBase64);
        return 'gemini-tts';
      } catch {
        // fallback below
      }
    }

    const tts = await fetchGeminiVoiceAudio(text, language);
    if (tts.ok && tts.audioBase64) {
      const mimeType = tts.mimeType || 'audio/wav';
      ttsCache.set(key, { mimeType, audioBase64: tts.audioBase64 });
      try {
        await playWav(mimeType, tts.audioBase64);
        return 'gemini-tts';
      } catch {
        // fallback below
      }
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
