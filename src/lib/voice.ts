import { Platform } from 'react-native';
import * as Speech from 'expo-speech';
import { createAudioPlayer } from 'expo-audio';
import { File, Paths } from 'expo-file-system';
import { fetchGeminiVoiceAudio } from './api';
import { Language } from './types';

let currentWebAudio: any = null;
let currentNativePlayer: ReturnType<typeof createAudioPlayer> | null = null;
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
  if (currentNativePlayer) {
    try {
      currentNativePlayer.pause();
      currentNativePlayer.remove();
    } catch {
      // ignore
    }
    currentNativePlayer = null;
  }
  Speech.stop();
}

export function prefetchGeminiVoice(text: string, language: Language) {
  if (!text.trim()) return;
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

// Plays real Gemini 3.8 Flash-Lite TTS WAV audio on BOTH web and native iOS/Android,
// falling back honestly to device expo-speech only when offline or server TTS is unavailable.
export async function speakWithGemini(
  text: string,
  language: Language,
  onDone?: () => void
): Promise<'gemini-tts' | 'device-speech'> {
  stopAllVoice();

  const key = `${language}:${text.trim()}`;
  let entry = ttsCache.get(key);
  if (!entry) {
    const tts = await fetchGeminiVoiceAudio(text, language);
    if (tts.ok && tts.audioBase64) {
      entry = { mimeType: tts.mimeType || 'audio/wav', audioBase64: tts.audioBase64 };
      ttsCache.set(key, entry);
    }
  }

  if (entry) {
    if (Platform.OS === 'web' && typeof Audio !== 'undefined') {
      try {
        const audio = new Audio(`data:${entry.mimeType};base64,${entry.audioBase64}`);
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
        // fall through
      }
    } else {
      try {
        const fileName = `clearalert_tts_${language}_${Math.abs(hashString(text))}.wav`;
        const wavFile = new File(Paths.cache, fileName);
        wavFile.create({ overwrite: true });
        wavFile.write(base64ToBytes(entry.audioBase64));
        const player = createAudioPlayer({ uri: wavFile.uri });
        currentNativePlayer = player;
        const sub = player.addListener('playbackStatusUpdate', (status) => {
          if (status.didJustFinish) {
            sub.remove();
            if (currentNativePlayer === player) {
              player.remove();
              currentNativePlayer = null;
            }
            onDone?.();
          }
        });
        player.play();
        return 'gemini-tts';
      } catch {
        // fall through to device speech
      }
    }
  }

  fallbackDeviceSpeech(text, language, onDone);
  return 'device-speech';
}

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0;
  }
  return hash;
}

function base64ToBytes(b64: string): Uint8Array {
  const clean = b64.replace(/^data:[^;]+;base64,/, '');
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const out: number[] = [];
  let buf = 0;
  let bits = 0;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (ch === '=') break;
    const val = alphabet.indexOf(ch);
    if (val < 0) continue;
    buf = (buf << 6) | val;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out.push((buf >> bits) & 0xff);
    }
  }
  return new Uint8Array(out);
}

async function fallbackDeviceSpeech(text: string, language: Language, onDone?: () => void) {
  const locale = language === 'hi' ? 'hi-IN' : language === 'de' ? 'de-DE' : 'en-US';
  try {
    const voices = await Speech.getAvailableVoicesAsync();
    const match = voices.find((v) => v.language?.toLowerCase().startsWith(language));
    if (language !== 'en' && !match) {
      onDone?.();
      return;
    }
    Speech.speak(text, {
      language: match?.language || locale,
      voice: match?.identifier,
      rate: 0.94,
      onDone,
      onStopped: onDone,
      onError: onDone,
    });
  } catch {
    if (language === 'en') {
      Speech.speak(text, { language: locale, rate: 0.94, onDone, onStopped: onDone, onError: onDone });
    } else {
      onDone?.();
    }
  }
}
