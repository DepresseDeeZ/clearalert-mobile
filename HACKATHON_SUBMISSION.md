# ClearAlert — Gemini New Year Hackathon Submission

- **Product:** ClearAlert
- **Live Website:** https://clearalert.umangraval.me/ *(static frontend deployed; backend API requires setting `VITE_API_BASE` to a hosted `server/index.mjs` instance)*
- **Web Repository:** https://github.com/DepresseDeeZ/clearalert
- **Mobile & Server Repository:** https://github.com/DepresseDeeZ/clearalert-mobile
- **Hackathon Deadline:** January 10, 2027, 11:59 PM Pacific Time

---

## 1. Problem Statement & Target Users
Official emergency alerts are dense, technical, and often written in a language residents do not read fluently. Non-native speakers, elderly family members, caregivers, and households with mobility or medical needs lose critical minutes figuring out what an official bulletin actually means for them.

## 2. Solution
ClearAlert takes real official warnings from government agencies, preserves the original agency wording verbatim, and uses Gemini to produce calm, structured, household-specific guidance in **English, Hindi, and German**, paired with Gemini TTS voice playback, grounded follow-up Q&A, multimodal scene/supply photo checks, and geographically verified nearby emergency resources.

## 3. Gemini Integration Explanation (150–300 words)
ClearAlert uses Google Gemini in a safety-critical, strictly grounded pipeline rather than an open-ended chatbot. On the server (`server/app.mjs`, `server/config.mjs`), every official warning fetched from NOAA NWS, Germany DWD, UN/EC GDACS, or USGS is sanitized against prompt injection inside `<untrusted_official_alert>` XML delimiters and sent to **`gemini-3.5-flash-lite`** (`thinking_level: "minimal"`) with structured JSON output enforcement. The model extracts and simplifies the bulletin into a validated schema containing a plain-language summary, member-specific `Do Now` / `Do Soon` / `Prepare` steps, verbatim source quotes, explicit `whatNotToDo`, `uncertainties`, and `missingInfo` fields—preserving severity, numbers, dates, locations, and emergency phone numbers.

For follow-up questions, `/api/ask-alert` enforces strict grounding: questions answered by the official bulletin return a `Grounded` badge with the exact supporting quote, while speculative questions (such as future street water depth) return an explicit `Refused · outside official alert` response. Multimodal support powers both `/api/analyze-hazard-photo` (scene assessment framed strictly inside the active warning with responder disclaimers) and `/api/audit-stock-photo` (72-hour supply kit gap detection with strict MIME and 5 MB validation).

For spoken clarity, `/api/tts` calls **`gemini-3.8-flash-lite-tts`** (with **`gemini-3.8-flash-tts`** fallback) on `v1beta` using the **`Kore`** voice and language-specific `speech_metadata` annotations in English, Hindi, and German, caching generated WAV audio for instant replay. Every live Gemini call records model ID, status, latency, cache hit, and `X-Request-Id` inside the Command Center's **Gemini Evidence** panel—without exposing secrets or personal data.

## 4. External APIs & Technical Architecture
- **Official Alerts:** US NOAA/NWS (`api.weather.gov`), Germany DWD (`api.brightsky.dev`), UN/EC GDACS, USGS Earthquakes.
- **Sensors & Context:** Open-Meteo Forecast & Flood (GloFAS), NASA EONET v3, Google News RSS.
- **Maps & Routing:** Google Maps Places API (New), Google Routes API, OpenStreetMap Overpass, OSRM (`router.project-osrm.org`), Leaflet monochrome tiles.
- **Clients:** Web (React 19, Vite 8, Tailwind v4, TypeScript) & Mobile (Expo SDK 58, React Native 0.88, TypeScript, Reanimated 4, `expo-location`, `AsyncStorage`).
- **Backend:** Express 5 with CORS allowlist, per-IP rate limits, `X-Request-Id`, input/MIME/size validation, bounded retries, and `node:test` contract suite.

## 5. 1–2 Minute Demonstration Sequence
- **0:00–0:15:** State the problem: official alerts are hard to act on quickly under stress or in a second language.
- **0:15–0:35:** Open the Command Center on `Live Feed` (NOAA NWS Los Angeles) or toggle to `Simulation` (showing the explicit `DEMO DATA — NOT AN OFFICIAL EMERGENCY WARNING` banner) alongside the verbatim official alert text.
- **0:35–0:55:** Show Gemini's structured household steps (`Do Now` / `Do Soon` / `Prepare`), switch language EN → HI → DE, expand **Why this recommendation?**, and point out `What not to do` and `Not stated in alert`.
- **0:55–1:15:** Tap **Listen** to play genuine `gemini-3.8-flash-lite-tts` (`Kore`) WAV audio, and ask one in-scope + one out-of-scope question under **Ask about this alert** to show `Grounded` vs `Refused`.
- **1:15–1:35:** Open **Safe Map** showing point-only/official polygon honesty (zero synthetic danger circle) and open **Gemini evidence** to show live model IDs, latencies, and `X-Request-Id`.
- **1:35–1:55:** Briefly show `ClearAlert Mobile` in Expo Go (GPS country auto-detect, `Guides` Multi-Hazard Union, `Weather & News`, and `Offline Emergency Card`).

## 6. Open-Source Dependencies & Attribution
- React, Vite, Tailwind CSS, Framer Motion, Leaflet, Lucide Icons (MIT)
- Expo SDK 58, React Native, Reanimated, AsyncStorage (MIT)
- Express, `cors`, `dotenv`, `@google/genai` (MIT / Apache-2.0)
- Public-domain / official guidance referenced in Crisis Guides: FEMA Ready.gov, BBK, USGS, NOAA, WHO, ICRC, and US CDC *Preparedness 101: Zombie Pandemic*.
- Adapted UI component inspiration: Aceternity UI / Magic UI patterns (reimplemented cleanly in `PremiumUI.tsx`), `beui-native` Reanimated patterns.

## 7. Known Limitations & Honest Status
- Static frontend is deployed at `https://clearalert.umangraval.me/`; backend server (`server/index.mjs`) currently runs locally on port `3001` and must be deployed to a Node host (e.g., Railway/Render) with `VITE_API_BASE` and `EXPO_PUBLIC_API_BASE` configured for full live production API access.
- Historical `.env` file in `clearalert-mobile` commit `4f787da` requires key rotation by the repo owner.
- Native mobile WAV playback of Gemini TTS currently plays in Expo web preview and falls back to `expo-speech` on native iOS/Android.
- Two-phone real-time Family Check-In sync requires wiring the provided `supabase/family_checkin.sql` schema to a live Supabase project.

## 8. How to Run Locally
```bash
# 1. Start the hardened API server (shared backend)
cd clearalert-mobile
cp .env.example .env   # add GEMINI_API_KEY and GOOGLE_MAPS_API_KEY
node server/index.mjs

# 2. Run automated backend contract tests
node --test server/server.test.mjs

# 3. Start Web app (in another terminal)
cd ../clearalert
npm install
npm run dev:web

# 4. Start Mobile app in Expo Go
cd ../clearalert-mobile
npm install
npx expo start --tunnel ngrok --clear --port 8081
```
