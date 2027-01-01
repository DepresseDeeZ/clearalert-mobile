# ClearAlert — Security & Privacy Review

**Review date:** 2027-01-02  
**Scope:** `clearalert` (web) and `clearalert-mobile` (mobile + shared Express API)  
**Note:** This review documents concrete findings and implemented mitigations. It is not a formal third-party security certification.

---

## 1. Secrets & Repository History Check

| Check | Result | Action |
|---|---|---|
| Active `.env` tracked in git (`clearalert`) | None | Verified clean |
| Active `.env` tracked in git (`clearalert-mobile`) | None (`.env` / `.env.local` in `.gitignore`) | Verified clean |
| Historical `.env` commit (`clearalert-mobile` `4f787da`) | **FOUND (`340` bytes)** before untracked in `81d5a14` | **Owner action required:** rotate `GEMINI_API_KEY` and `GOOGLE_MAPS_API_KEY` immediately; optionally scrub history (`git filter-repo`) if repository is made public |
| Client-side secret exposure | None (`GEMINI_API_KEY` and `GOOGLE_MAPS_API_KEY` stay strictly on server) | Web uses `VITE_API_BASE` only; mobile uses `EXPO_PUBLIC_API_BASE` only |

---

## 2. OWASP-Aligned Controls Implemented (`server/app.mjs`, `server/safety.mjs`, `server/config.mjs`)

| Risk Area | Previous State | Implemented Mitigation |
|---|---|---|
| **Broken Access / CORS** | Unrestricted `cors()` allowing any website | Explicit allowlist (`localhost:5173`, `127.0.0.1:5173`, `localhost:4173`, `localhost:8081`, `localhost:19006`, `https://clearalert.umangraval.me`, plus `ALLOWED_ORIGINS` env var). Disallowed browser origins receive HTTP `403`. |
| **Resource Exhaustion / Abuse** | No rate limiting | In-memory sliding-window rate limiters: `120 req/min` per IP on general `/api/*` and `30 req/min` per IP on expensive Gemini endpoints (`/api/translate-alert`, `/api/ask-alert`, `/api/tts`, `/api/audit-stock-photo`, `/api/analyze-hazard-photo`). Returns `429` with `Retry-After`. |
| **Injection / Malformed Input** | Unvalidated `lat`/`lon`, image MIME, sizes | `parseCoords()` enforces finite `[-90, 90]` / `[-180, 180]` (`400`). `validateImagePayload()` allows only `image/jpeg`, `image/png`, `image/webp` (`400`), valid base64, and max `5 MB` (`413`). |
| **Prompt Injection (Untrusted External Alerts)** | External alert text interpolated directly into Gemini prompt | `sanitizeUntrustedText()` strips control characters and neutralizes closing delimiter tags; external alert text is wrapped in `<untrusted_official_alert>...</untrusted_official_alert>` with explicit instructions treating it strictly as data. |
| **AI Output Integrity** | Partial parsing only | `validateTranslationPlan()` enforces required `headline`, non-empty `steps[]`, valid `priority` enum, and capped string arrays (`whatNotToDo`, `uncertainties`, `missingInfo`). Invalid output returns `502` with `retryable: true`. |
| **Sensitive Data in Logs** | Basic error logging | Structured JSON logs include only `ts`, `requestId`, `method`, `path`, `status`, and `durationMs`. Request bodies, medical notes, household members, photos, and API keys are never logged. |
| **Error Leakage** | Raw `String(err)` returned in responses | Production mode omits internal stack/error details and returns safe user-facing messages with `X-Request-Id`. |
| **Availability / Upstream Timeouts** | Single-shot fetch | `fetchWithRetry()` applies `AbortSignal.timeout(5500)` with 1 bounded retry (`350ms` backoff) on 5xx or timeout. |

---

## 3. Remaining Security & Privacy Limitations
1. **In-memory rate limiting** resets on server restart and does not share state across multiple replicas (add Redis/edge rate limiting before scaling horizontally).
2. **No user authentication** on backend routes (acceptable for single-user/demo public alert lookups; required before enabling persistent multi-user cloud accounts or write endpoints).
3. **Historical `.env` in `clearalert-mobile` commit `4f787da`** must be rotated by the repository owner.
4. **Optional Supabase Family Sync** (`supabase/family_checkin.sql`) should enable and audit Row-Level Security policies before connecting production user accounts.
