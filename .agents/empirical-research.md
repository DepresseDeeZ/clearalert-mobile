# Empirical Research Playbook (ClearAlert Mobile)

Before accepting a new feature, library, or design idea:

1. **Check against principles first.** Read `.agents/design-principles.md`. If the idea adds clutter to `Now`, pushes users out of the app, fakes data, or violates the official-alerts-only safety rule, reject or move it behind a secondary sheet.
2. **Verify against live docs and APIs.** Do not trust memory for Expo SDK 58 versions, Gemini model names, or public government endpoints. Query official docs or hit the live JSON endpoint with a timeout and inspect the real response.
3. **Measure before optimizing.** Check file sizes, re-render boundaries, network timeouts, and bundle impact before adding heavy dependencies (for example, we skipped `@shopify/react-native-skia` because `react-native-svg` already covers our needs cleanly).
4. **Verify after building.** Run `tsc --noEmit`, hit every changed API route, scan UI copy for banned patterns (em dashes, `Sparkles`, fake claims), inspect real rendered screenshots, and commit only working, tested units on the feature branch.
5. **Be honest about gaps.** State plainly what could not be verified (missing API key, no physical Android device attached, or unprovisioned Supabase project).
