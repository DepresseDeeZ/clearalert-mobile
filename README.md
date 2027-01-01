# ClearAlert Mobile

> A warning only saves lives if people understand it and act.

**ClearAlert Mobile** is a React Native / Expo SDK 58 emergency response app built for the **Gemini New Year Hackathon** (Cerebral Valley & Google DeepMind). It turns official government warnings worldwide into calm, clear steps in **English, Hindi, and German**, with live GPS safe routing, Gemini voice narration, offline emergency cards, and verified local quick-dial numbers.

---

## What's Inside

- **4 Calm Tabs (`Now`, `Prepare`, `Guides`, `Family`)**
  - **Now:** Active official warning, countdown window, calm household checklist, live weather/gust/river strip, single-row utility actions (`Official text`, `Safe map`, `Listen`, `Sensors`), and bottom `Call 911/112/119` + `Ask question` bar.
  - **Prepare:** 72-hour household supply tracker, expiry tracking, photo supply check, and offline emergency card with haptic **Slide-to-Call**.
  - **Family:** Household check-in status board (`Safe` / `Need help`) with shareable room code and Supabase Realtime schema (`supabase/family_checkin.sql`).
- **US-First + Global Official Alerts**
  - **United States (`Los Angeles`, `New York`):** Official **NOAA / National Weather Service** (`api.weather.gov`)
  - **Germany (`Paderborn`):** Official **DWD BrightSky API**
  - **Worldwide (`Mumbai`, `Tokyo`, any coordinates):** **UN/EC GDACS** + **USGS Earthquakes** + **NASA EONET v3**
  - **GPS Country Auto-Detect (`src/lib/geo.ts`):** Detects your country on-device via `expo-location` and automatically sets the official feed and verified emergency number (`911`, `112`, `999`, `119`, `000`, `111`, `193`).
- **Full-Screen In-App Safe Map (`InAppMapSheet.tsx`)**
  - Monochrome OpenStreetMap tiles (light/dark matched, zero watermark), live GPS blue dot, red dashed hazard zone + avoid banner, **Google Maps Places API** shelters, **Google Routes API** decoded polylines, and a floating turn-by-turn card (`Places`, `Start`, `End`).
- **Fast Gemini AI Stack (`server/config.mjs`, `server/app.mjs`)**
  - **`gemini-3.5-flash-lite` (`thinking_level: "minimal"`):** Structured alert explanation (`Do Now` / `Do Soon` / `Prepare`, `whatNotToDo`, `uncertainties`, `missingInfo`) and grounded Q&A.
  - **`gemini-3.8-flash-lite-tts` (primary) / `gemini-3.8-flash-tts` (fallback), voice `Kore`:** Calm, clear WAV narration in English, Hindi, and German via `v1beta` `speech_metadata` annotations, with honest fallback to `expo-speech` when unavailable.
  - **Vision Supply Check:** Identifies visible items and flags missing 72-hour essentials from a pantry photo.
- **Apple HIG Light/Dark Design + Liquid Glass Chrome**
  - Automatic light/dark appearance switching, dynamic Hindi Devanagari line heights, reduced-motion respect, and `BlurView` floating tab bar.

---

## Safety Rules

1. Never predicts disasters or invents warnings.
2. Shows official agency text verbatim one tap from every action plan.
3. Labels every practice scenario **TEST SIMULATION**.
4. Uses only verified emergency numbers (`911`, `112`, `110`, `116117`, `999`, `119`, `000`).
5. Keeps `GEMINI_API_KEY` and `GOOGLE_MAPS_API_KEY` strictly on the server (`.env` is gitignored).

---

## Run Locally

### 1. API Server

```bash
cd server
# Set GEMINI_API_KEY and GOOGLE_MAPS_API_KEY in ../.env
node ../server/index.mjs
```

### 2. Mobile App (Expo Go)

```bash
npm install
npx expo start --tunnel ngrok --clear
```

Open the printed `exp://` URL in **Expo Go** on your phone, or press `w` for the web preview.

### Typecheck & Health

```bash
npx tsc --noEmit
npx expo-doctor
```

---

## Skills & Credits

- Installed project skills: [`23jmo/jmo-skills`](https://github.com/23jmo/jmo-skills), Lauren Tan's `pstack` (`cursor/plugins`), and [`superdesigndev/superdesign-skill`](https://github.com/superdesigndev/superdesign-skill).
- Reanimated UI primitives adapted from [`starc007/beui-native`](https://github.com/starc007/beui-native) (`AnimatedStatusDot`, `AnimatedSparkline`, `SlideToCall`).
- App icon & favicon generated with Nano Banana.
