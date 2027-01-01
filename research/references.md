# ClearAlert Mobile — Phase 1 Research References

> Date: 2027-01-01 | Branch: `rework/v2-calm-mobile` | Code changes: **None** (Research phase only)

## 1. Hackathon Strategy Video (`AoxK3JpxbRc`)
- **URL:** https://www.youtube.com/watch?v=AoxK3JpxbRc
- **Title:** *"The Claude Code workflow that helped me win 5 Hackathons in a Row"* — Johnathan Mo
- **Companion repo:** https://github.com/23jmo/jmo-skills (installed locally in `.agents/skills/`: `interview`, `ste`, `better-ui`, `animate`, `agentation`, `codex`)
- **Access honesty note:** Direct video frame/audio streaming inside this workspace is unavailable (no browser YouTube playback tool used here). Findings below come from indexed public summaries and the creator's own README in `23jmo/jmo-skills`.
- **Key Principles Applied to ClearAlert:**
  1. **Think backward from the winning demo:** Lock the exact 3-minute live demo flow before rebuilding screens so every interaction serves what judges actually see and feel.
  2. **Spec before code (`/interview`):** Write `DESIGN.md` and lock architecture decisions one by one before writing Phase 3 code.
  3. **Craft & Restraint (`/better-ui` + `/animate`):** Exact optical alignment, zero nested card-soup, `0.96` tactile press scale, `bounce: 0` icon transitions, purposeful motion gated behind reduced-motion.
  4. **Clear technical framing (`/ste`):** Every screen and pitch claim must explain real working tech clearly in plain language.

## 2. Design Showcases (Principles Only — Never Copy)
- **Dribbble Premium App Tag:** https://dribbble.com/tags/premium-app
- **Awwwards Mobile Apps:** https://www.awwwards.com/websites/mobile-apps/
- **Extracted Principles:**
  - **Editorial Type Scale over Card Chrome:** Large, high-contrast display headlines with tight tracking (`-0.025em` to `-0.035em`) carry hierarchy directly on the canvas so you need far fewer borders and boxes.
  - **One Hero Focal Point Above the Fold:** Premium apps avoid stacking 4 pills + 3 badges + 2 cards before the core message. Use generous breathing room (`24–32pt` section breaks).
  - **Physics-Based Restraint:** Springs and subtle depth shifts only confirm state change or guide attention — never continuous bouncing or decorative neon gradients.
  - **Surface Separation Without Box Soup:** Use subtle tonal background shifts, thin single-axis hairlines (`1px` bottom dividers), and whitespace rather than bordered cards inside bordered cards.

## 3. Real Emergency & Weather App Benchmarks
- **Flighty (Apple Design Award winner):** Borrowed the airport split-flap mental model; **Smart States** show only what matters at *this exact minute*; absolute time remaining (`"in 12m"`) beats clock timestamps; strict green/amber/red semantic coding.
- **Apple Weather:** Dynamic atmospheric calm; scannable anchor metric above the fold; **progressive disclosure** (tap a summary row to open detailed metrics in a modal/sheet instead of crowding the main screen).
- **NINA (BBK Germany) & FEMA (US):** Inverted pyramid crisis UX:
  1. *What is happening?* (Official alert headline)
  2. *Where?* (Affected area / quick map access)
  3. *What do I do right now?* (Short numbered action steps)
  - Offline-first resilience so essential guides and numbers stay readable with zero cellular reception.

## 4. Platform Guidelines
- **Apple Human Interface Guidelines (HIG):**
  - Dynamic Type & Accessibility categories (`accessibility1`–`5`) — containers must wrap cleanly and expand vertically without clipping.
  - Never communicate danger by color alone — pair crimson/amber/emerald with explicit icons and labels.
  - Minimum `44×44pt` touch targets (`48×48dp` on Material), especially under panic/low-dexterity conditions.
- **Google Material 3 (M3 Expressive):**
  - 8dp spacing grid (`8 / 16 / 24 / 32`).
  - Clear type roles (Display / Headline / Title / Body / Label) with script-aware line heights (critical for Hindi Devanagari!).
  - Physics-based spring motion rather than rigid linear eases.

## 5. Official APIs & Live Data Sources
| Source | Endpoint / Docs | Auth | Notes |
| :--- | :--- | :--- | :--- |
| **DWD Official Alerts (BrightSky)** | `https://api.brightsky.dev/alerts` | None | Verified live for Paderborn (`51.7189, 8.7575`) — returned 2 real active warnings (`WINDBÖEN`, `GLÄTTE`) |
| **BBK NINA Civil Protection** | `https://warnung.bund.de/api31/dashboard/{ARS}.json` | None | District ARS `057740000000` (Kreis Paderborn); OpenAPI: https://github.com/nmooor/nina-api |
| **Open-Meteo Weather** | `https://api.open-meteo.com/v1/forecast` | None | Live temp, gusts, past 5 days + 3-day precip for API soil index |
| **Open-Meteo Flood (GloFAS)** | `https://flood-api.open-meteo.com/v1/flood` | None | Verified live 7-day river discharge forecast |
| **USGS Earthquakes** | `https://earthquake.usgs.gov/fdsnws/event/1/query` | None | M2.5+, past 24h, 600 km radius |
| **Google Flood Forecasting API** | Flood Hub (research.google) | Waitlist | Cited as global expansion roadmap (requires pilot approval) |

## 6. Gemini API Model Audit (Verified Against Current Docs)
- **`gemini-helium`** (`CURRENT`, in `server/index.mjs`): Fast, token-efficient default for structured JSON alert personalization, grounded Q&A, and multimodal pantry photo audit.
- **`gemini-3.8-flash-tts`** (`CURRENT`, in `server/index.mjs`): Expressive calm voice narration (`v1beta` / `response_modalities: ["audio"]`).
- **`gemini-transcribe-1`** (`CURRENT`, `v1beta`): Dedicated speech-to-text across 93 languages — ideal for *"Ask about this alert by voice"* if we record short voice clips via `expo-audio`.
- **`gemini-live-1`** (`CURRENT`, `v1beta`): Optional bidirectional WebRTC/WebSocket live voice streaming (heavier setup; evaluate in Phase 4).
- **`gemini-decision-2`** (`CURRENT`, `v1beta`): Optional zero-output-token rubric/triage scoring.
- **Deprecated models check:** Zero legacy `gemini-2.5-*`, `gemini-2.0-*`, `gemini-1.5-*`, or `gemini-4-argon` references exist in our codebase.
