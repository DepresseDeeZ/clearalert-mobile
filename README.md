# ClearAlert Mobile (Expo Go)

Native mobile app for the **Gemini New Year Hackathon** built with **React Native + Expo (SDK 58)**, **Cosmos.so-inspired bento minimalism**, and **`23jmo/jmo-skills`** (`interview`, `ste`, `better-ui`, `animate`, `agentation`, `codex` inside `.agents/skills/`).

## Preview on Your Phone (Expo Go)
```powershell
cd C:\Users\UMANG\.gemini\antigravity\scratch\clearalert-mobile
npx expo start
```
Scan the QR code with **Expo Go** on Android or iOS.

## Optional Gemini API Backend (`gemini-helium` + `gemini-3.8-flash-tts`)
```powershell
copy .env.example .env
# Add GEMINI_API_KEY=<your_key> inside .env
node server/index.mjs
```
## Engineering workflow and credits
- `jmo-skills` (MIT): [23jmo/jmo-skills](https://github.com/23jmo/jmo-skills) installed in `.agents/skills/` (`interview`, `ste`, `better-ui`, `animate`, `agentation`, `codex`).
- `pstack` (MIT): [cursor/plugins/pstack](https://github.com/cursor/plugins/tree/main/pstack) (60 skills by Lauren Tan / @poteto) installed in `.agents/pstack/`.
- Design spec: [DESIGN.md](DESIGN.md)
- Phase 1 research: [research/](research/)

Even without a key, the mobile app runs live official German DWD warnings (`api.brightsky.dev/alerts`), Open-Meteo weather, Open-Meteo Flood / GloFAS river discharge, USGS earthquakes, native phone camera, native `expo-speech` voice (`en-US`, `hi-IN`, `de-DE`), Google Maps directions, and offline `AsyncStorage` persistence.
