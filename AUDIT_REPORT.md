# ClearAlert — Repository Audit Report (Mirror)

See the canonical full audit report in the web repository (`clearalert/AUDIT_REPORT.md`).

## Critical P0 Summary for `clearalert-mobile` & Shared Server
- **P0-3 (Shelter fallback):** `server/index.mjs`, `src/lib/api.ts`, and `App.tsx` previously fell back to hardcoded Paderborn shelters regardless of user coordinates. Fixed in this upgrade: geographic proximity validation (`<= 25 km`) and honest unavailable state outside Paderborn.
- **P0-4 (Synthetic map circle):** `src/components/InAppMapSheet.tsx` previously rendered a hardcoded red circle offset from the user location. Fixed in this upgrade: synthetic circle removed; official geometry only when returned by the alert source.
- **P0-5 (API contract mismatch):** `/api/official-alerts` now returns a unified canonical schema used identically by both web and mobile.
- **P0-7 (Historical `.env` in commit `4f787da`):** A `340`-byte `.env` file existed in commit `4f787da` before being untracked in `81d5a14`. **Action required by repo owner:** rotate `GEMINI_API_KEY` and `GOOGLE_MAPS_API_KEY` immediately, and consider rewriting git history if the repo is ever made public.
- **P1-1 (Server hardening):** Added explicit CORS allowlist, per-IP rate limiting, `X-Request-Id`, strict coordinate/MIME/size validation, bounded retries with timeouts, and XML prompt-injection delimiters.
