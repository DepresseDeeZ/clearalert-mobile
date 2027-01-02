/**
 * Central verified model identifiers, safety policy, and server constants.
 * All Gemini model IDs verified against official Google Gemini API docs (MCP).
 */
export const MODELS = {
  text: 'gemini-3.5-flash-lite',
  decision: 'gemini-decision-2',
  ttsPrimary: 'gemini-3.8-flash-tts',
  ttsFallback: 'gemini-3.8-flash-lite-tts',
  ttsVoice: 'Kore',
};

export const TTS_VOICE_BY_LANG = {
  en: 'Kore',
  de: 'de-de-advisor-3',
  hi: 'hi-in-advisor-1',
};

export const FAST_GEN_CONFIG = { thinking_level: 'minimal' };

export const DEFAULT_ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://localhost:8081',
  'http://localhost:19006',
  'https://clearalert.umangraval.me',
];

export const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_SHELTER_RADIUS_KM = 25;
export const PADERBORN_CENTER = { lat: 51.7189, lon: 8.7575 };

export const SAFETY_POLICY = [
  'Official warnings must remain accessible in their original wording.',
  'Gemini may explain or simplify warnings, but must not replace the original source.',
  'Gemini must not invent evacuation instructions.',
  'Gemini must not invent emergency telephone numbers.',
  'Gemini must not claim a location is safe without authoritative evidence.',
  'Uncertain information must be explicitly labelled.',
  'Missing information must remain missing rather than being fabricated.',
  'Simulated scenarios must be visibly labelled as DEMO DATA: NOT AN OFFICIAL EMERGENCY WARNING.',
  'Emergency guidance must distinguish official instructions from general preparedness suggestions.',
  'Gemini must never provide clinical, medical, or mental-health advice; mention only practical preparedness logistics (such as packing prescribed medicines or mobility aids).',
  'ClearAlert never replaces official emergency services or civil protection agencies.',
];

export const PADERBORN_REFERENCE_SHELTERS = [
  {
    id: 'pb-1',
    name: 'St. Vincenz-Krankenhaus Paderborn',
    type: 'hospital',
    lat: 51.7204,
    lon: 8.7545,
    address: 'Am Busdorf 2, 33098 Paderborn',
    note: '24/7 emergency department on elevated ground',
    verification: 'cached-regional-reference',
  },
  {
    id: 'pb-3',
    name: 'Schutzenhof Paderborn',
    type: 'shelter',
    lat: 51.7248,
    lon: 8.7618,
    address: 'Schutzenplatz 1, 33102 Paderborn',
    note: 'Large municipal gathering hall',
    verification: 'cached-regional-reference',
  },
  {
    id: 'pb-4',
    name: 'Bruderkrankenhaus St. Josef',
    type: 'hospital',
    lat: 51.7186,
    lon: 8.7676,
    address: 'Husener Str. 46, 33098 Paderborn',
    note: 'Emergency medical center with backup power',
    verification: 'cached-regional-reference',
  },
  {
    id: 'pb-2',
    name: 'Feuerwehr Paderborn (Hauptwache)',
    type: 'fire_station',
    lat: 51.7145,
    lon: 8.742,
    address: 'Breslauer Str. 36, 33098 Paderborn',
    note: 'Rescue and civil defense coordination hub',
    verification: 'cached-regional-reference',
  },
];

export const TTS_STYLE_BY_LANG = {
  en: 'calm, steady, clear emergency guidance with crisp articulation and measured pacing',
  hi: 'शांत, स्पष्ट और स्थिर आपातकालीन मार्गदर्शन, साफ उच्चारण और धीमी गति के साथ',
  de: 'ruhige, klare und deutliche Notfallanleitung mit ruhigem Tempo und sauberer Aussprache',
};
