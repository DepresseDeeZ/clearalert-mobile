# Design Principles (ClearAlert Mobile)

Durable rules we check before making any UI, copy, or code decision.

1. **Five-second clarity beats decoration.** On an emergency screen, a stressed person must spot three things right away: the risk, what to do next, and the call button (`112`). Everything else moves one tap deeper.
2. **Official truth stays untouched.** Never invent warnings or predict disasters. Show verbatim official text one tap or less from plain advice. Mark every test scenario `TEST SIMULATION`.
3. **Calm, human copy.** Write short sentences a neighbor would say aloud. No em dashes, no sparkles or magic wands, no words like "AI-powered", "Smart Scan", or "seamless".
4. **No cards inside cards.** Use whitespace, typography weight, and single horizontal hairlines (`#E2E0D7`) instead of nested bordered boxes.
5. **Fast on a mid-range phone.** Paint cached data immediately, refresh in the background with short timeouts, and isolate ticking timers so the screen never stalls.
6. **Zero fake states.** Never pretend a photo scan, translation, or sync worked when it did not. Show honest loading, empty, offline, and error messages with one clear recovery button.
7. **Stay inside the app.** Maps, routes, official text, voice questions, and offline cards open inside ClearAlert without forcing users out to another app.
8. **Built for everyone.** At least `48pt` tap targets, dynamic text scaling, extra line height for Hindi Devanagari, color always paired with text and icons, and reduced-motion fallbacks.
9. **Least code that works.** Follow `pstack` discipline: keep components focused, name data shapes first, delete dead code after migrating callers, and verify runtime behavior before claiming done.
