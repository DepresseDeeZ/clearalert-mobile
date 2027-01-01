# ClearAlert Mobile Design System (v2)

This file locks the visual rules, copy voice, motion, and component patterns before we rebuild the screens in Phase 3.

## Promise and voice

A warning only saves lives if people understand it and act.

Copy rules (from the Humanizer guide):
- Write like a calm neighbor giving clear directions. Short sentences. Plain verbs.
- No em dashes in UI copy or labels. Use commas, periods, or colons.
- No sparkles, magic wands, or chatbot wording. Never write "AI-powered", "Smart Scan", "Demo Engine", or "seamless".
- When something is a test, label it plainly: `TEST SIMULATION`.
- When Gemini cannot answer a question from the official bulletin, it says: `I don't know from the official alert. Follow local emergency instructions.`
- Keep official text intact. Never rewrite quotes or change numbers.

## Navigation

Three tabs only:
1. `Now`: Risk level, next action, official alert text (one tap or less), voice question button, in-app map trigger, and emergency call button.
2. `Prepare`: Household supplies, pantry photo check, offline emergency card, and Google Sheets export.
3. `Family`: Live two-phone check-in using Supabase Realtime and a 6-character join code.

The in-app map, official verbatim sheet, and advanced weather/sensor screen open from `Now` as native sheets or pushed views. Nobody leaves the app to find a shelter route.

## Google API architecture (server proxied)

All keys stay in `server/.env`, never inside the Expo client bundle.
- Alert plan and grounded Q&A: `gemini-helium`
- Voice question transcription: `gemini-transcribe-1`
- Calm spoken audio: `gemini-3.8-flash-tts` (falls back to device `expo-speech` offline)
- Supply photo check: `gemini-helium` vision
- In-app shelters and routes: Google Maps Places API and Routes API (falls back to OpenStreetMap / verified Paderborn directory when `GOOGLE_MAPS_API_KEY` is missing)
- Supply backup: CSV download ready for Google Sheets, with optional Sheets export later

## Colors (Calm Daylight)

| Token | Hex | Use |
| :--- | :--- | :--- |
| `canvas` | `#F7F6F2` | App background, warm paper tone |
| `surface` | `#FFFFFF` | Primary action sheet, tab bar, modals |
| `surfaceMuted` | `#EEECE5` | Pressed rows, subtle inactive chips |
| `divider` | `#E2E0D7` | Single horizontal hairlines (no box soup) |
| `ink` | `#141619` | Headlines, body text, primary button fill |
| `inkSecondary` | `#4E545E` | Supporting text, instructions |
| `inkMuted` | `#6E7480` | Timestamps, metadata |
| `safe` | `#0F6E56` | Calm status, checked steps, "I'm safe" |
| `safeBg` | `#EBF5F1` | Safe pill tint |
| `caution` | `#9A4D09` | Watch level, low supplies |
| `cautionBg` | `#FCF4E6` | Watch pill tint |
| `danger` | `#B3261E` | Warning level, emergency call `112`, "I need help" |
| `dangerBg` | `#FCEEEE` | Warning banner tint |
| `official` | `#1A4DB5` | Official agency source link and verbatim strip |
| `officialBg` | `#EEF3FC` | Official source tint |

Never show danger with color alone. Pair every semantic color with an icon and a plain text label.

## Typography

Use system sans (`SF Pro` on iOS, `Roboto` on Android) with fluid scaling enabled (`allowFontScaling={true}`). Add extra line height for Hindi Devanagari text so vowel marks never clip.

| Role | Size / Weight | Tracking | Line height (EN/DE) | Line height (HI) |
| :--- | :--- | :--- | :--- | :--- |
| Display status | `32 / 800` | `-0.8` | `36` | `42` |
| Screen title | `22 / 700` | `-0.4` | `28` | `34` |
| Action step title | `16 / 700` | `-0.1` | `22` | `27` |
| Body | `15 / 400` | `0` | `22` | `27` |
| Label / Chip | `12 / 600` | `0.3` | `16` | `20` |
| Meta / Time | `12 / 500` | `0` | `16` | `18` (`tabular-nums`) |

## Spacing and radii

- Base grid: `8pt` (`4, 8, 12, 16, 20, 24, 32`).
- Screen horizontal padding: `20pt`.
- Section gap: `24pt`. No cards inside cards. Separate rows inside a list with a single `1px` bottom divider (`#E2E0D7`).
- Minimum touch target: `48x48pt` on every tappable control.
- Radii: outer sheet/card `20pt`, primary button `14pt`, pill `999pt`. Concentric rule: `outer = inner + padding` when nested.

## Icons

One set only: `lucide-react-native`, `strokeWidth={2}` for body/controls, `2.25` for active tab icons. No emoji icons, no Sparkles, no magic wands.

## Motion

- Library: `react-native-reanimated` + `react-native-gesture-handler` + `expo-haptics`.
- Button press: scale `0.96`, `150ms`, ease-out. Disabled buttons never scale.
- Sheets and modals: slide/fade with zero bounce (`damping: 26, stiffness: 280`).
- Tab switches: instant state change, no laggy slide.
- Reduced motion: read `useReducedMotion()` / `AccessibilityInfo.isReduceMotionEnabled()`. Replace translation/scale with a short opacity fade.
- Timer isolation: keep countdown ticks inside a dedicated leaf component so the rest of `Now` never re-renders every second.

## States

Every data screen handles four states cleanly:
1. Loading: show cached data immediately when present; otherwise show calm flat placeholder bars.
2. Empty: plain sentence telling the user what to do next (example: "No official alerts for Paderborn right now.").
3. Offline: subtle amber top bar ("Offline. Showing saved alert from 14:20.") with retry button.
4. Error: honest reason plus one Retry button. Never swallow errors silently.

## Components

- `StatusHeader`: compact top bar showing city, data freshness, and `EN / HI / DE` switch.
- `PrimaryCallButton`: high-contrast `Call 112` trigger (`48pt+`, opens dialer).
- `ActionRow`: borderless row with step number/check circle, title, one-line instruction, and bottom hairline divider.
- `OfficialSheet`: bottom sheet holding the verbatim official DWD/BBK text beside the simplified summary.
- `AskVoiceSheet`: hold-to-talk microphone sheet showing transcript, grounded answer, or honest "I don't know" response.
- `InAppMapSheet`: full-height in-app map with shelter pins, route polyline, walk/drive ETA, and shelter selector.
- `OfflineCard`: high-contrast single-screen summary of the last saved alert, top 3 steps, household notes, and verified phone numbers.
