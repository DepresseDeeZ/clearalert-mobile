# ClearAlert Mobile — Honest Phase 1 Audit

> Audited on branch `rework/v2-calm-mobile` (no code changes made).

## Screenshot Status (Honest Disclosure)
- **Native mobile screenshots could NOT be captured in this environment.**
  - `node_modules/react-native-web` is **not installed** (`False`).
  - Android SDK / emulator (`adb`) and iOS Simulator are **not installed** on this Windows PC.
  - Because Phase 1 strictly forbids code/dependency changes, I did not install `react-native-web` or fake screenshots.
  - **Action plan for Phase 3:** Either test/capture real phone screenshots via **Expo Go** (sent by user) or ask permission to add `react-native-web` purely for local visual verification alongside real phone testing.

## File Footprint Audit
| File | Size | Role |
| :--- | ---: | :--- |
| `src/data/presets.ts` | 19.6 KB | Hardcoded household, supplies, shelters, 3-language plans |
| `server/index.mjs` | 17.8 KB | Express + `@google/genai` proxy (not yet called by app!) |
| `src/components/AlertScreen.tsx` | 14.0 KB | Alert tab (overloaded — too many sections & state updates) |
| `src/components/SuppliesScreen.tsx` | 8.1 KB | Supplies tab (**fake scan result** — does not call backend yet!) |
| `App.tsx` | 8.1 KB | Root 5-tab shell |
| `src/lib/api.ts` | 6.8 KB | Direct public API calls (**zero caching**) |
| `src/components/MonitorScreen.tsx` | 6.5 KB | Weather + risk formula (belongs behind an Advanced screen) |
| `src/components/FamilyScreen.tsx` | 5.4 KB | Local-only check-in (does not sync between 2 phones) |
| `src/components/MapScreen.tsx` | 4.8 KB | Shelter list only (no inline interactive map preview yet) |

## What Looks Generic / AI-Generated
1. **Cards inside cards (box soup):**
   - `AlertScreen.tsx`: Bordered `CountdownRing`, bordered `stepRow` items, bordered `rawBox`, and bordered `phoneRow` items ALL sit inside outer bordered `card` containers. Visually noisy and instantly reads like a generated template.
2. **Cluttered above-the-fold hierarchy:**
   - Before reading the first action step, a panicked user sees: header + subtitle + 3-button lang pill + 4 scrollable simulation pills + 2 status badges + headline + summary + countdown box + 2 action buttons. That breaks the **"5-second emergency comprehension"** goal.
3. **5 tabs dilute focus:**
   - `Alert`, `Map`, `Supplies`, `Monitor`, `Family` treats scientific telemetry (`Monitor`) as equally urgent to life-saving action (`Now`). Rework target: **3 tabs (`Now`, `Prepare`, `Family`)** — Map opens from `Now`, Monitor/risk index lives inside an Advanced screen.
4. **Hardcoded demo personas:**
   - Names like `"Dadi (Grandma)"`, `"Aarav"`, `"Milo (Dog)"` are hardcoded instead of editable onboarding/profile fields.
5. **No true design-system discipline:**
   - `THEME` in `src/lib/theme.ts` is only 690 bytes — lacks a real semantic typography scale, spacing scale, light/dark token structure, Hindi Devanagari line-height overrides, or state-specific surface tokens.
6. **Silent fake behavior (must fix immediately per safety rules):**
   - `SuppliesScreen.tsx`: Picking a photo unconditionally displays `"Scan complete... add 9 L sealed drinking water"` **without calling `/api/audit-stock-photo`**. Violates *"No fake data or buttons that do nothing"*.
   - `AlertScreen.tsx`: Calls local hardcoded plans only; does not call `server/index.mjs` `/api/translate-alert` or `/api/tts`.
   - `FamilyScreen.tsx`: Updates only local `AsyncStorage`; never syncs between two phones.

## Performance Bottlenecks Measured / Identified
1. **1-second full-screen re-render loop (`AlertScreen.tsx`):**
   - `useState(secondsLeft)` + `setInterval(..., 1000)` sits at the root of `AlertScreen`, triggering a full reconciliation of the entire checklist, verbatim box, phone rows, and ScrollView every second.
   - **Fix:** Isolate the ticking timer into its own memoized leaf component (`<ActionCountdown />`).
2. **Zero instant cache on startup (`App.tsx` + `src/lib/api.ts`):**
   - Cold launch fires 4 remote fetches (`BrightSky`, `Open-Meteo Weather`, `Open-Meteo Flood`, `USGS`) with no cached snapshot in `AsyncStorage` — user stares at empty states / fallback dashes (`—`) on slow networks.
   - **Fix:** Stale-while-revalidate cache in `AsyncStorage` (render last known alert + timestamp in `<50ms`, refresh silently in background).
3. **No abort timeouts on direct phone fetches (`src/lib/api.ts`):**
   - If one public API stalls on poor cellular signal, `Promise.all` waits indefinitely.
   - **Fix:** Per-request `AbortController` timeouts (e.g., 5s) + clear offline indicator with retry button.
4. **No Reduced Motion or Dynamic Type support:**
   - `ScalePressable` runs spring/timing animations without checking `AccessibilityInfo.isReduceMotionEnabled()`.
   - Fixed `lineHeight` values risk clipping Hindi Devanagari glyphs or iOS/Android large accessibility font sizes.
5. **No loading / empty / offline / error UI states:**
   - Silent `catch {}` blocks swallow errors completely. Zero pull-to-refresh (`RefreshControl`).
6. **Non-UI-thread animation:**
   - `ScalePressable` uses React Native's legacy `Animated` API rather than `react-native-reanimated` worklets (acceptable for simple scale, but bottom sheets, shared transitions, and gesture interactions benefit from Reanimated).
