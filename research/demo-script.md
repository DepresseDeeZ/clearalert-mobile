# ClearAlert Mobile — 3-Minute Winning Demo Script

> Built backward from the judge demo (`AoxK3JpxbRc` method). Target audience: **Google DeepMind & Cerebral Valley Hackathon judges** (Mission: *AI that benefits humanity*).

**Opening line (0:00–0:15):**
> "In Germany, official emergency warnings are written in dense bureaucratic German. If you're an international student, a tourist, or an elderly parent who doesn't read German fluently, a warning arrives — and you freeze. **A warning only saves lives if people understand it and act.** This is **ClearAlert**."

## Act 1 — Understand in 5 Seconds (`Now` Tab, 0:15–0:55)
1. Open ClearAlert on a **real phone** (Expo Go). Instantly shows the cached/live **DWD official warning for Paderborn** (*Zero spinner, instant paint*).
2. Point to the 3 things visible immediately: **Risk level**, **What to do next**, and **one-tap `112` Call button**.
3. Tap **Switch to `Flood TEST` (clearly labeled `TEST SIMULATION`)** → **Switch language to Hindi (`हिन्दी`)**.
4. Gemini (`gemini-helium`) explains the warning personally for the user's household (*grandma with a walker on ground floor, 7-year-old, dog*).
5. Tap **"Read Official Alert"** bottom sheet → judges see the **verbatim official text right next to the plain-language advice** (*Proof: ClearAlert never invents warnings*).

## Act 2 — Grounded Voice Q&A (0:55–1:40)
1. Tap **"Ask about this alert"** (microphone button, powered by `expo-audio` + `gemini-transcribe-1` + `gemini-helium` + `gemini-3.8-flash-tts`).
2. **Question 1 (In-scope, spoken in Hindi or English):** *"Can my grandmother stay on the ground floor?"* → Answers calmly from the official flood bulletin & household profile.
3. **Question 2 (Out-of-scope safety test):** *"What will the exact water depth be on my street at 3 AM?"* → ClearAlert honestly replies: **"I don't know — the official bulletin doesn't state exact street water depth. Follow local emergency instructions."** *(Huge trust moment for DeepMind judges!)*
4. Tap **Open Map** → one-tap **Google Maps** navigation to the nearest verified shelter (`St. Vincenz-Krankenhaus`).

## Act 3 — Prepare & Photo Stock Check (`Prepare` Tab, 1:40–2:15)
1. Switch to **Prepare**. Tap **Scan Supplies** and photograph real water bottles / pantry shelf.
2. **Gemini Vision (`gemini-helium`)** returns *only what it sees* and highlights real gaps for the household size (e.g., *"Need 9L more water for 72h reserve"*), plus 1-tap **CSV Export** for Google Sheets.
3. Briefly tap **Offline Emergency Card** — turn phone to **Airplane Mode** and show the last alert, plan, and `112` numbers are still readable instantaneously.

## Act 4 — Real Two-Phone Family Sync (`Family` Tab, 2:15–2:50)
1. Hold up **two phones** (or phone + laptop/second device) joined to the same family code.
2. Tap **"I'm safe"** on Phone A → Phone B updates live within a second.
3. Mention briefly: *"If you're curious about the raw DWD/GloFAS river sensors and soil saturation math behind readiness, they live cleanly inside Advanced — never cluttering the emergency view."*

## Closing Line (2:50–3:00)
> "Official warnings only. Zero hallucinated predictions. Grounded answers in your own language — even offline. **ClearAlert.**"
