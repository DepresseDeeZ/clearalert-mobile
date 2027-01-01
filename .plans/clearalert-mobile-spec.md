# ClearAlert Mobile — Implementation Spec

**Hackathon:** Gemini New Year Hackathon (Cerebral Valley & Google DeepMind, Dec 31 – Jan 10)  
**Target Platform:** Native Mobile App via **Expo Go** (React Native + TypeScript)  
**Flagship Region:** Germany (`Stadt Paderborn`, ARS `057740000000`, `lat 51.7189`, `lon 8.7575`)  
**Workflow Source:** Johnathan Mo (`23jmo/jmo-skills`: `interview`, `ste`, `better-ui`, `animate`, `agentation`, `codex`)

## 1. Winning 2-Minute Demo Flow (Built Backward from Judging)
1. Open **ClearAlert** on phone via Expo Go — immediately see **real live DWD official warnings** for Paderborn (*Wind Gusts*, *Icy Surfaces*) or tap **Flood Test Simulation** / **Tsunami Test Simulation**.
2. Official German warning sits verbatim beside ClearAlert's plain-language, household-personalized steps in **English, Hindi (`हिन्दी`), or German (`Deutsch`)**.
3. Tap **Listen** — plays calm voice narration (`gemini-3.8-flash-tts` when API key set, native `expo-speech` offline fallback) with haptic pulse.
4. Tap **Safe Map** → distance-ranked verified shelters/hospitals → one-tap **Google Maps** navigation deep link.
5. Tap **Supplies** → capture/pick a pantry photo via native phone camera → **Gemini Vision** detects items & gaps → **Export CSV (Sheets)**.
6. Tap **Monitor** → live Open-Meteo weather + GloFAS river discharge + transparent **Risk Model** (API soil saturation, NOAA Heat Index, `c = √(gh)` coastal travel-time physics — never fake earthquake prediction).
7. Tap **Family** → one-tap **"I'm safe" / "I need help"** status board with native share sheet.

## 2. Live API Stack
- **Official Alerts:** `https://api.brightsky.dev/alerts?lat=51.7189&lon=8.7575` (DWD official German warnings, zero key).
- **River Discharge / Flood Hydrology:** `https://flood-api.open-meteo.com/v1/flood` (Copernicus GloFAS 7-day forecast, zero key).
- **Weather Telemetry:** `https://api.open-meteo.com/v1/forecast`.
- **Seismic Feed:** `https://earthquake.usgs.gov/fdsnws/event/1/query` (M2.5+, 24h, 600 km).
- **Safe Havens:** OpenStreetMap Overpass API with verified Paderborn fallback directory.
- **Gemini AI Stack (Backend Proxy `server/index.mjs`):**
  - `gemini-helium` — structured alert translation & personalization (`ai.interactions.create`)
  - `gemini-helium` Vision — monthly pantry/kit photo audit
  - `gemini-3.8-flash-tts` — natural calm voice narration

## 3. Non-Negotiable Safety Rule
- Gemini **never** predicts disasters or invents warnings.
- Official alerts are always shown verbatim beside ClearAlert's simplified steps.
- Every statistical risk metric (`Antecedent Precipitation Index`, `NOAA Heat Index`, `river_discharge / mean`, `c = √(gh)`) is transparently labeled **"Statistical Risk Model — Not an Official Warning"**.
- Every simulation scenario carries a crisp `TEST SIMULATION` badge.

## 4. Cosmos UI + `better-ui` + `animate` Design Tokens
- Warm alabaster canvas (`#F6F6F3`), crisp white bento cards (`#FFFFFF`), subtle borders (`#E4E3DC`), deep charcoal ink (`#141517`).
- Semantic alert palette only when earned: Emerald `#0D7A5F`, Amber `#B45309`, Crimson `#B91C1C`, Official Blue `#1D4ED8`.
- Concentric border radii (`outer = inner + padding`), tactile press scale `0.96` (`150ms` ease-out), crisp haptic feedback (`expo-haptics`), `tabular-nums` on countdown & sensor metrics.
