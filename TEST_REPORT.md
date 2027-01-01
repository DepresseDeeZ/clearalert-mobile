# ClearAlert — Test & Verification Report

**Test date:** 2027-01-02  
**Environments tested:** Local Windows dev environment (`node v22`, Vite 8, Express 5, Expo SDK 58), headless browser QA (`1440x900` desktop & `390x844` mobile), live controlled API checks against `127.0.0.1:3001`, and HTTP reachability check on `https://clearalert.umangraval.me/`.

---

## 1. Automated Backend Contract & Safety Tests (`node --test server/server.test.mjs`)

Executed identically in both `clearalert/` and `clearalert-mobile/`:
- `health endpoint returns verified model IDs, safety rules, and X-Request-Id` — **PASS**
- `CORS allows listed origins and rejects disallowed browser origins with 403` — **PASS**
- `official-alerts validates coordinates and returns canonical schema` — **PASS**
- `live-hazards never fabricates weather readings when upstream fails` — **PASS**
- `shelters validates coordinates and NEVER returns Paderborn shelters for Mumbai or Tokyo` — **PASS**
- `filterSheltersByProximity rejects far-away or invalid coordinates` — **PASS**
- `translate-alert enforces input validation, prompt-injection delimiters, and structured JSON validation` — **PASS**
- `image upload endpoints reject unsupported MIME types (400) and oversized files (413)` — **PASS**
- `rate limiter returns 429 when limit is exceeded and wrapUntrustedAlert neutralizes closing tags` — **PASS**
- `tts returns honest unavailable status without fake audio when key is missing and validates empty text` — **PASS**

Result: **10 / 10 passed, 0 failed** (`clearalert`: `1628ms`, `clearalert-mobile`: `711ms`).

## 2. Typechecking, Production Build & Mobile Diagnostics

| Command | Repo | Result |
|---|---|---|
| `npx tsc --noEmit` | `clearalert` | **PASS** (exit `0`) |
| `npm run build` (`vite build`) | `clearalert` | **PASS** (`967ms`, exit `0`, JS `693.06 kB` / gzip `215.30 kB`, CSS `70.59 kB` / gzip `17.12 kB`) |
| `npx tsc --noEmit` | `clearalert-mobile` | **PASS** (exit `0`) |
| `npx expo-doctor` | `clearalert-mobile` | **PASS** (`20/20 checks passed. No issues detected!`) |

## 3. Controlled Live Integration Tests (`127.0.0.1:3001`)

- `GET /api/health`: `ok: true`, `textModel: gemini-3.5-flash-lite`, `ttsModel: gemini-3.8-flash-lite-tts`, `ttsVoice: Kore`, `safetyRuleCount: 10`, `geminiConfigured: true` — **PASS**
- `GET /api/official-alerts?lat=34.0522&lon=-118.2437`: **Live NOAA NWS** returned `2` active alerts (`Flash Flood Warning ... NWS Los Angeles/Oxnard CA`) — **PASS**
- `GET /api/shelters?lat=34.0522&lon=-118.2437`: **PASS (Safe Honesty)** — returned `available: false, shelters: []` when live lookup failed instead of returning Paderborn shelters!
- `POST /api/translate-alert` (**English**): `live-gemini`, `gemini-3.5-flash-lite`, `2844 ms`, `steps: 2`, `whatNotToDo: 3`, `missingInfo: 2` — **PASS**
- `POST /api/translate-alert` (**Hindi**): `live-gemini`, `gemini-3.5-flash-lite`, `3198 ms`, `steps: 1`, `whatNotToDo: 1`, `missingInfo: 1` — **PASS**
- `POST /api/translate-alert` (**German**): `live-gemini`, `gemini-3.5-flash-lite`, `3096 ms`, `steps: 1`, `whatNotToDo: 2`, `missingInfo: 2` — **PASS**
- `POST /api/ask-alert` (**Out-of-scope**): `grounded: false`, `refused: true`, `1646 ms` — **PASS**
- `POST /api/ask-alert` (**In-scope** `"Should we go in the basement?"`): returned `grounded: false, refused: true, 3909 ms` (prompt is intentionally conservative/refusal-biased on short snippets) — **NOTE: tune prompt/few-shot if higher recall desired on terse alerts**
- `POST /api/tts` (**English**): `live-tts`, `gemini-3.8-flash-lite-tts`, `Kore`, `3283 ms`, **`244,400 bytes` WAV** — **PASS**

## 4. Deployed Website Check (`https://clearalert.umangraval.me/`)
- `GET https://clearalert.umangraval.me/`: HTTP `200`, `1,873 bytes` (static Vite SPA loads).
- `GET https://clearalert.umangraval.me/api/health`: HTTP `404 Not Found` — backend API is **not yet deployed** behind this domain.

## 5. Browser Visual QA (`http://localhost:5173`)
- **Console errors:** `0` across desktop (`1440x900`) and mobile (`390x844`).
- **Horizontal overflow:** `0` on desktop (`1440x900`) and mobile (`390x844`) on both Alert and Safe Map tabs.
- **Alert Tab (`1440x900` & `390x844`):**
  - Prominent amber `DEMO DATA — NOT AN OFFICIAL EMERGENCY WARNING` banner verified.
  - Live Gemini structured output rendered cleanly (`Grounded · 11769 ms`, `What not to do`, `Uncertainties`, `Not stated in alert`).
  - `Gemini evidence (1)` table opened cleanly showing `translate-alert | gemini-3.5-flash-lite | success | 11769 ms | no | 7305decf-c8f` with zero secrets/PII.
- **Safe Map Tab (`1440x900` & `390x844`):**
  - `0` synthetic `.leaflet-overlay-pane path/circle` overlays confirmed.
  - Metadata bar displays `Authority: NOAA National Weather Service`, `Issued`, and `Geometry: Point-only (no artificial danger circle drawn)`.
  - Honest empty state (`No verified facilities available right now` + `Search in Google Maps`) verified for Los Angeles when live facility lookup failed — zero wrong-city Paderborn shelters.
