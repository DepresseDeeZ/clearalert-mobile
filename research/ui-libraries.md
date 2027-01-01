# UI Libraries Audit (All 9 Requested Sources)

> Audited empirically on 2027-01-01 against Expo SDK 58 (`React Native 0.88.2`) and ClearAlert Web (`Vite + React + Tailwind`).

| # | Source | Platform | Best Components for ClearAlert | How We Use It |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `https://beui.dev` (`starc007/beui-native`) | **Expo / React Native** + Web | `slide-button`, `sparkline`, `line-chart`, `voice-orb`, `number-ticker`, `tabs`, `todo-list`, `toast` | **Cloned & adapted into ClearAlert Mobile** (`SlideToCall`, `AnimatedSparkline`, `AnimatedStatusDot`, `useReducedMotion`). Zero `uniwind` lock-in; wired directly to Apple HIG Light/Dark tokens. |
| 2 | `https://www.cosmos.so/search/elements/ui%20design` | Design discovery (no npm pkg) | Editorial bento composition, restrained whitespace, crisp hairline rhythm | Visual direction applied to `Now`, `Prepare`, `Family`, and `Welcome` screens. |
| 3 | `https://www.affectui.com` | React DOM (Web) | `Agent Island`, `Approval Gate`, `Tool Call Card`, `Thinking Loader`, `Decision Inbox` | Best fit for **ClearAlert Web** showing live grounded-answer trace / official-source verification step cleanly. |
| 4 | `https://evilcharts.com` | React DOM (Recharts / ECharts) | Animated radial bar, area charts, custom tooltips | Best fit for **ClearAlert Web** hydrology & exposure charts (on Mobile we use `AnimatedSparkline` with `react-native-svg`). |
| 5 | `https://ui.aceternity.com` | React DOM (Tailwind + Motion) | Bento grids, spotlight hero, glowing borders | Web landing page sections only (`clearalert`), never crowded onto mobile emergency screens. |
| 6 | `https://coss.com/ui` | React DOM (Base UI + Tailwind) | Accessible dialogs, clean inputs, chat composer, forms | Web app accessible primitives (replaces hand-rolled web forms/menus). |
| 7 | `https://magicui.design` | React DOM (Tailwind + Motion) | `Animated Beam`, `Number Ticker`, subtle dock | Web landing page showing `Official Alert -> Gemini -> Household Action` flow. |
| 8 | `https://reactbits.dev` | React DOM (Motion / GSAP / CSS) | Rotating text, decrypt/shiny text, subtle backgrounds | Web landing page accents only. |
| 9 | `https://github.com/rolldot/rolldot` | **Remotion (Programmatic Video)** | React-to-MP4 launch reels, music-synced demo cuts | **Hackathon demo video!** Can generate a polished 60-90s launch intro clip for the Cerebral Valley submission. |

## Map Libraries Audited
- **Current in-app map (works inside Expo Go today):** Leaflet inside `react-native-webview` (iOS/Android) and `iframe` (web) with verified shelter pins, route line, and `/api/route` (Google Maps Routes API when `GOOGLE_MAPS_API_KEY` is set, direct distance estimate otherwise).
- **Native production upgrade:** `react-native-maps` (`PROVIDER_GOOGLE`) once you build a custom EAS dev build with a Google Maps SDK key (not required for Expo Go demo).

## Why Web Libraries Were Not Forced Into Expo Go
React DOM libraries (`affectui`, `evilcharts`, `aceternity`, `coss`, `magicui`, `reactbits`) render HTML tags (`<div>`, `<svg>` DOM) and CSS stylesheets that crash React Native's native iOS/Android bridge. Using **`beUI Native`** adapted to our `ThemeProvider` keeps Expo Go passing **20/20 `expo-doctor` checks** with genuine UI-thread Reanimated animations.
