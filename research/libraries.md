# ClearAlert Mobile — Library & Backend Evaluation (Expo SDK 58)

> Verified against Expo SDK 58 (React Native `0.88.2`, React `19.3.0`) compatibility.

## Motion, UI & Media Libraries
| Library | SDK 58 Status | Recommendation | Why |
| :--- | :--- | :--- | :--- |
| **`react-native-reanimated`** (`~3.17+`) | Compatible (Expo Go supported; requires Babel plugin last + RN 0.88) | **ADD (Phase 3)** | UI-thread spring transitions, smooth tab/sheet motion, built-in `useReducedMotion()` hook, 60fps on mid-range Android. |
| **`react-native-gesture-handler`** (`~2.x`) | Compatible (`GestureHandlerRootView` at root) | **ADD (Phase 3)** | Required by bottom sheet & smooth swipe-to-dismiss gestures on emergency sheets. |
| **`@gorhom/bottom-sheet`** (`^5.x`) | Compatible (v5 only — v4 breaks on Reanimated v3) | **EVALUATE / ADD** | Ideal for one-tap **"Read Official Alert"**, **"Ask by Voice"**, and **"Offline Card"** sheets without leaving `Now`. *(Compare against `@expo/ui/community/bottom-sheet` in Phase 3 before installing.)* |
| **`@shopify/react-native-skia`** (`2.14.x`) | Compatible inside Expo Go SDK 58 | **SKIP for now** | Heavy bundle size & unneeded complexity for a calm emergency app. `react-native-svg` already handles crisp rings & icons cleanly. |
| **`expo-image`** (`~58.x`) | First-party built-in | **ADD (Phase 3)** | Disk/memory caching, smooth crossfade transitions, superior rendering for pantry audit photos & offline cards. |
| **`expo-audio`** (`~58.x`) | First-party built-in (replaces `expo-av`) | **ADD (Phase 4)** | Required for recording voice questions (*"Ask about this alert by voice"*) and playing **`gemini-3.8-flash-tts`** audio cleanly. |
| **`expo-haptics`** (`~58.0.8`) | Already installed | **KEEP** | Subtle tactile confirmation on primary actions and check-ins. |
| **`lucide-react-native`** (`^1.98.0`) | Already installed | **KEEP** | Single consistent icon set (stroke scaled by text weight, zero emoji icons!). |
| **`react-native-maps`** | Native module | **EVALUATE** | Check Expo Go compatibility on SDK 58; fallback is static map preview + one-tap Google Maps deep link so it never crashes. |

## Backend Option Evaluation (Phase 4 Feature #5: Real 2-Phone Family Check-In Sync)
> Asking user approval BEFORE choosing or provisioning any backend.

| Option | Pros | Cons | Recommendation |
| :--- | :--- | :--- | :--- |
| **A. Supabase (Free Tier + Realtime)** | Real Postgres + **live WebSocket Realtime** (phone 1 taps "I'm safe" → phone 2 updates in `<300ms`), Row-Level Security, shareable 6-char Family Join Code, Supabase MCP already available here! | Requires creating a free Supabase project + env URL/anon key (stored safely, never secrets). | **Recommended** for instant hackathon wow-factor & real 2-phone live sync. |
| **B. Express + SQLite / JSON Room API on `server/index.mjs`** | Zero external accounts, runs entirely locally on your Wi-Fi / single deploy (Railway/Render). | No true push realtime unless polled every 2–3s; requires deploying server publicly so judges outside your Wi-Fi can sync. | Good zero-signup backup if you don't want Supabase. |
| **C. Firebase Firestore** | Strong offline persistence out of the box. | More SDK weight / setup friction in Expo SDK 58 vs Supabase REST/JS. | Secondary option. |

## Security Check
- **Rule:** `GEMINI_API_KEY` stays strictly on `server/index.mjs` (never bundled in Expo client JS or `EXPO_PUBLIC_*`).
- Only non-secret public endpoints or Supabase public `anon` key (with strict RLS scoped to a random family code) touch the app.
