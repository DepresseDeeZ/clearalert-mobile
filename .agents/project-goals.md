# Project Goals and Metrics (ClearAlert Mobile)

How we measure success for the overall project and each subsystem.

## Overall Hackathon Goal
A calm, trustworthy mobile app that turns real German official warnings into personalized action steps in English, Hindi, and German, verified end to end for the Gemini New Year Hackathon (deadline Jan 11 at 08:59 CET).

## Subsystem Metrics

| Subsystem | Success Measure | How We Verify |
| :--- | :--- | :--- |
| **Now (Home)** | Risk, next step, official text link, and `Call 112` visible above the fold on `390x844` without scrolling. | Visual inspection + `tsc --noEmit` + screenshot review |
| **Cold Start & Speed** | Cached alert renders immediately on relaunch; countdown tick re-renders only `ActionCountdown`, not `Now`. | Inspect component tree + `AsyncStorage` cache read test |
| **Grounded Voice Q&A** | In-scope questions answer strictly from official bulletin + household profile. Out-of-scope questions reply `"I don't know from the official alert."` | Live curl/API test against `/api/ask-alert` |
| **In-App Map** | Map renders inside ClearAlert with shelter pins and route info; upgrades to Google Maps Places/Routes when `GOOGLE_MAPS_API_KEY` is set. | Open Map sheet test + backend `/api/shelters` test |
| **Prepare & Photo Check** | Honest photo scan via `/api/audit-stock-photo` (`gemini-helium` vision), never fakes success when key is absent. CSV backup works for Google Sheets. | Endpoint response test + UI state check |
| **Offline Card** | Last alert, top 3 steps, household notes, and `112 / 110 / 116117` readable with network disabled. | Toggle airplane/offline simulation + verify cached display |
| **Family Sync** | Real 2-phone sync via Supabase Realtime with 6-character join code (with clean local fallback clearly labeled until Supabase env vars are added). | Schema + RLS + Realtime subscription verification |
| **Safety & Security** | Zero API keys in client bundle; zero fake predictions; zero em dashes or AI-icon tells in user copy. | Regex scan of `src/` + `App.tsx` |
