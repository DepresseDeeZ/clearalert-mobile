# ClearAlert — Release & Hackathon Readiness Checklist

## P0 — Critical Functionality & Safety
- [x] Sync hardened `/api/official-alerts` & `/api/tts` to BOTH `clearalert/server/` and `clearalert-mobile/server/`
- [x] Align frontend `/api/official-alerts` contract to canonical response fields (`title`, `headline`, `description`, `sent`, `expires`, `issuingAuthority`, `url`, `geometry`, `geometryPrecision`)
- [x] Remove fabricated weather measurements from `/api/live-hazards` when upstream fails (`weather: null`)
- [x] Remove fabricated supply items from `/api/audit-stock-photo` when `!ai` (`503`)
- [x] Visibly label every simulation as `"DEMO DATA — NOT AN OFFICIAL EMERGENCY WARNING"`
- [x] Show honest Gemini failure banner + Retry button (never masquerade fallback as live AI output)
- [x] Remove unconditional Paderborn shelter fallback from backend, mobile `api.ts`, and mobile `App.tsx`
- [x] Validate shelter coordinates and cached shelters against user's actual area (`<= 25 km`)
- [x] Remove synthetic hazard circles from both web (`SafeMapView.tsx`) and mobile (`InAppMapSheet.tsx`) maps; render only official GeoJSON polygons when present
- [x] Preserve original official alert text verbatim alongside simplified guidance
- [x] Display source, issuing authority, issued time, validity (`expiresAt`), and geometry precision
- [x] Verified emergency numbers only (`911`, `112`, `110`, `116 117`, `999`, `119`, `000`, `111`, `193`, `100`, `108`)

## P1 — Gemini & Core Product
- [x] Verify all Gemini model IDs against official docs MCP (`gemini-3.5-flash-lite`, `gemini-3.8-flash-lite-tts`, `gemini-3.8-flash-tts`, voice `Kore`)
- [x] Centralize model IDs & safety policy in `server/config.mjs`
- [x] Implement structured Gemini explanation (`whatIsHappening`, `whoMayBeAffected`, `whatNotToDo`, `uncertainties`, `missingInfo`, `steps`) with strict schema validation
- [x] Test English, Hindi, and German live translations preserving numbers/severity/phone numbers
- [x] Implement and verify real Gemini 3.8 Flash-Lite TTS (`audio/wav`, `Kore`, EN/HI/DE) with honest `unavailable` error state
- [x] Add prompt-injection defense (`<untrusted_official_alert>` XML delimiters + tag stripping)
- [x] Add **Gemini Evidence** developer panel in Command Center (capability, model, status, latency, cached, `requestId`)

## P1 — Security & Reliability
- [x] Keep private API keys strictly server-side
- [ ] **OWNER ACTION:** Rotate API keys that existed in historical `clearalert-mobile` commit `4f787da` (`340` bytes `.env`)
- [x] Replace unrestricted CORS with explicit allowlist (`ALLOWED_ORIGINS` supported)
- [x] Add per-IP sliding-window rate limiting (`120/min` general, `30/min` AI routes)
- [x] Validate coordinates, language codes, image MIME types (`jpeg`/`png`/`webp`), and `5 MB` upload limit
- [x] Add request timeouts (`5.5s`) and bounded retries (`1` retry on 5xx/timeout)
- [x] Safe structured logging with `X-Request-Id` (zero PII/bodies/secrets logged)

## P1 — Web, Mobile & Submission
- [x] Web `npx tsc --noEmit` & `npm run build` pass (`0` errors)
- [x] Mobile `npx tsc --noEmit` & `npx expo-doctor` pass (`20/20`)
- [x] Backend contract tests pass (`10/10` in both repos)
- [x] Live integration tests pass on `127.0.0.1:3001` (with note on conservative in-scope Q&A refusal)
- [x] Audit, Security, Hackathon Submission, Test, and Release docs created
- [ ] **BLOCKED (external hosting required):** Deploy `server/index.mjs` to a Node host (e.g., Railway/Render) and set `VITE_API_BASE` + `EXPO_PUBLIC_API_BASE` so `https://clearalert.umangraval.me/api/*` works live without local server
- [ ] **NOT TESTED (hardware required):** Physical iOS/Android device full backgrounding & native audio playback matrix
