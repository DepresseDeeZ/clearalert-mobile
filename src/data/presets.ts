import { ActionStep, AlertMode, HouseholdMember, Language, LiveDwdAlert, Shelter, SupplyItem } from '../lib/types';

export const PADERBORN = {
  name: 'Paderborn, Germany',
  lat: 51.7189,
  lon: 8.7575,
  ars: '057740000000',
  emergencyNumbers: [
    { label: 'Emergency / Fire / EMS', number: '112', note: 'EU-wide life-threatening' },
    { label: 'Police', number: '110', note: 'Immediate police help' },
    { label: 'Medical On-Call', number: '116117', note: 'Non-emergency urgent care' },
  ],
};

export const INITIAL_MEMBERS: HouseholdMember[] = [
  { id: 'm1', name: 'Umang (You)', role: 'self', age: 26, note: 'Primary contact', status: 'safe' },
  { id: 'm2', name: 'Dadi (Grandma)', role: 'elderly', age: 74, note: 'Heart meds + walker', status: 'pending' },
  { id: 'm3', name: 'Aarav', role: 'child', age: 7, note: 'Spare clothes & water', status: 'safe' },
  { id: 'm4', name: 'Milo (Dog)', role: 'pet', age: 4, note: 'Leash + 3 days kibble', status: 'pending' },
];

export const INITIAL_SUPPLIES: SupplyItem[] = [
  { id: 's1', name: 'Drinking Water (sealed)', category: 'water', have: 18, target: 27, unit: 'L', expiresAt: '2027-09' },
  { id: 's2', name: 'Canned / Dry Food', category: 'food', have: 9, target: 18, unit: 'cans', expiresAt: '2027-06' },
  { id: 's3', name: 'Prescription Meds & First Aid', category: 'medical', have: 1, target: 2, unit: 'kit', expiresAt: '2027-03' },
  { id: 's4', name: 'Power Bank & Batteries', category: 'power', have: 1, target: 2, unit: 'unit' },
  { id: 's5', name: 'Flashlight / Headlamp', category: 'power', have: 2, target: 2, unit: 'pcs' },
  { id: 's6', name: 'Waterproof ID Folder', category: 'documents', have: 1, target: 1, unit: 'folder' },
  { id: 's7', name: 'Pet Food & Leash', category: 'pets', have: 2, target: 3, unit: 'day' },
];

export const FALLBACK_SHELTERS: Shelter[] = [
  { id: 'pb-1', name: 'St. Vincenz-Krankenhaus', type: 'hospital', lat: 51.7204, lon: 8.7545, address: 'Am Busdorf 2, 33098 Paderborn', note: '24/7 Emergency department', distanceKm: 0.3, etaMinWalk: 4 },
  { id: 'pb-3', name: 'Schützenhof Paderborn', type: 'shelter', lat: 51.7248, lon: 8.7618, address: 'Schützenplatz 1, 33102 Paderborn', note: 'High-capacity municipal hall', distanceKm: 0.7, etaMinWalk: 9 },
  { id: 'pb-4', name: 'Brüderkrankenhaus St. Josef', type: 'hospital', lat: 51.7186, lon: 8.7676, address: 'Husener Str. 46, 33098 Paderborn', note: 'Hospital w/ backup power', distanceKm: 0.7, etaMinWalk: 9 },
  { id: 'pb-2', name: 'Feuerwehr Paderborn HQ', type: 'fire_station', lat: 51.7145, lon: 8.742, address: 'Breslauer Str. 36, 33098 Paderborn', note: 'Rescue & civil defense hub', distanceKm: 1.2, etaMinWalk: 14 },
];

export const TEST_SIMULATIONS: Record<Exclude<AlertMode, 'live'>, { title: string; source: string; officialText: string; minutes: number }> = {
  'flood-test': {
    title: 'TEST: Urban Flood Warning — Paderborn',
    source: 'DWD / NINA Simulation',
    minutes: 90,
    officialText:
      'TEST ALERT — NOT AN ACTUAL EMERGENCY. Cumulative rainfall expected above 45 mm/3h with localized surface runoff in low-lying streets. Avoid basements and underground garages. Move vulnerable persons and medicines to elevated floors.',
  },
  'tsunami-test': {
    title: 'TEST: Coastal Tsunami Advisory',
    source: 'Coastal Warning Simulation',
    minutes: 25,
    officialText:
      'TEST ALERT — NOT AN ACTUAL EMERGENCY. Simulated coastal wave advisory following offshore seismic event. Move inland and above 10m elevation on foot immediately. Do not use cars.',
  },
  'heat-test': {
    title: 'TEST: Extreme Heat Warning — Paderborn',
    source: 'DWD Heat Advisory Simulation',
    minutes: 180,
    officialText:
      'TEST ALERT — NOT AN ACTUAL EMERGENCY. Forecast afternoon temperature above 37°C with high night minimums. Avoid outdoor exertion 11:00–17:00 and check on elderly relatives.',
  },
};

export function getLocalizedPlan(
  mode: AlertMode,
  lang: Language,
  liveAlert: LiveDwdAlert | null
): { headline: string; summary: string; spoken: string; steps: ActionStep[] } {
  if (mode === 'live' && liveAlert) {
    const isWind = /wind/i.test(liveAlert.eventEn);
    const isIce = /icy|glätte|slip/i.test(liveAlert.eventEn);
    if (lang === 'hi') {
      return {
        headline: isWind
          ? 'तेज़ हवाओं की आधिकारिक चेतावनी — बाहर रखी हल्की चीज़ें सुरक्षित करें।'
          : isIce
          ? 'सड़क पर फिसलन (बर्फ़) की चेतावनी — बुज़ुर्गों और बच्चों का ध्यान रखें।'
          : 'आधिकारिक DWD मौसम चेतावनी जारी है।',
        summary: `${liveAlert.headlineEn} — जर्मन सरकारी DWD फ़ीड से सीधे प्राप्त।`,
        spoken: `पडरबॉर्न के लिए आधिकारिक DWD चेतावनी। ${isWind ? 'तेज़ हवाएँ चल रही हैं। बालकनी और बाहर की ढीली चीज़ें बाँध दें।' : 'सड़क पर फिसलन हो सकती है। धीरे चलें और बुज़ुर्गों का हाथ पकड़ें।'}`,
        steps: [
          { id: 'l1', title: isWind ? 'बालकनी की चीज़ें अंदर रखें' : 'धीरे चलें और फिसलन से बचें', detail: isWind ? 'गमले, कुर्सियाँ और ढीले कवर सुरक्षित करें।' : 'ग्रिप वाले जूते पहनें; दादी को अकेले बाहर न जाने दें।', priority: 'now', forWho: 'पूरा परिवार' },
          { id: 'l2', title: 'पावर बैंक और फ़ोन चार्ज रखें', detail: 'मौसम बिगड़ने पर बिजली जा सकती है।', priority: 'soon', forWho: 'सभी सदस्य' },
          { id: 'l3', title: 'बुज़ुर्गों की हालचाल पूछें', detail: 'फ़ोन कर पुष्टि करें कि सब सुरक्षित घर के अंदर हैं।', priority: 'prepare', forWho: 'दादी (74)' },
        ],
      };
    }
    if (lang === 'de') {
      return {
        headline: isWind
          ? 'Amtliche Windböen-Warnung — lose Gegenstände jetzt sichern.'
          : isIce
          ? 'Amtliche Glättewarnung — Rutschgefahr im Straßenverkehr.'
          : liveAlert.headlineDe,
        summary: liveAlert.descriptionDe || liveAlert.headlineDe,
        spoken: `Amtliche DWD-Warnung für Paderborn. ${liveAlert.instructionDe || liveAlert.headlineDe}`,
        steps: [
          { id: 'l1', title: isWind ? 'Lose Gegenstände sichern' : 'Rutschfeste Schuhe & langsam fahren', detail: liveAlert.instructionDe || 'Schutzmaßnahmen beachten.', priority: 'now', forWho: 'Gesamter Haushalt' },
          { id: 'l2', title: 'Powerbank & Handy laden', detail: 'Für kurzfristige Ausfälle griffbereit halten.', priority: 'soon', forWho: 'Alle' },
          { id: 'l3', title: 'Oma kurz anrufen', detail: isIce ? 'Nicht allein bei Glätte hinausgehen.' : 'Prüfen, ob Fenster fest geschlossen sind.', priority: 'prepare', forWho: 'Dadi (74)' },
        ],
      };
    }
    return {
      headline: isWind
        ? 'Official wind gusts active — secure loose items outside now.'
        : isIce
        ? 'Icy surfaces warning — protect Grandma and slow down outside.'
        : liveAlert.headlineEn,
      summary: `${liveAlert.descriptionEn || liveAlert.headlineEn} (Live DWD feed for Paderborn)`,
      spoken: `Live DWD warning for Paderborn. ${liveAlert.instructionEn || liveAlert.headlineEn}`,
      steps: [
        { id: 'l1', title: isWind ? 'Secure balcony & yard items' : 'Wear grip shoes & avoid black ice', detail: liveAlert.instructionEn || 'Follow official municipal advice.', priority: 'now', forWho: 'Whole household' },
        { id: 'l2', title: 'Keep phone & power bank charged', detail: 'Prepare for short localized weather disruptions.', priority: 'soon', forWho: 'Everyone' },
        { id: 'l3', title: 'Check on Grandma & Aarav', detail: isIce ? 'Keep Grandma indoors until pavements clear.' : 'Ensure windows are latched and Milo stays leashed.', priority: 'prepare', forWho: 'Elderly & kids' },
      ],
    };
  }

  if (mode === 'tsunami-test') {
    const t = {
      en: {
        headline: 'Move inland to higher ground on foot right now.',
        summary: 'TEST SIMULATION: Low-lying coastal zones face sudden wave surges. Skip your car and move above 10 m elevation.',
        spoken: 'Test tsunami advisory. Leave low ground on foot immediately and take medicines, IDs, and family members uphill.',
        steps: [
          { id: 't1', title: 'Leave low ground immediately', detail: 'Walk uphill away from water. Avoid driving into traffic.', priority: 'now' as const, forWho: 'Everyone' },
          { id: 't2', title: 'Help Grandma with meds first', detail: 'Bring heart medication, glasses, and walker.', priority: 'now' as const, forWho: 'Dadi (74)' },
          { id: 't3', title: 'Keep Aarav & Milo close', detail: 'Hold hands and secure pet leash before exiting.', priority: 'soon' as const, forWho: 'Child & pet' },
        ],
      },
      hi: {
        headline: 'तुरंत पैदल ऊँची और सुरक्षित जगह पर निकलें।',
        summary: 'टेस्ट सिमुलेशन: तटीय निचले इलाकों में तेज़ लहरों का ख़तरा। गाड़ी न निकालें, पैदल ऊँचाई पर जाएँ।',
        spoken: 'यह टेस्ट सुनामी चेतावनी है। तुरंत पैदल ऊँची जगह जाएँ और केवल ज़रूरी दवाइयाँ व कागज़ात साथ लें।',
        steps: [
          { id: 't1', title: 'निचला इलाका तुरंत छोड़ें', detail: 'पानी से दूर ऊँचाई की ओर पैदल बढ़ें।', priority: 'now' as const, forWho: 'पूरा परिवार' },
          { id: 't2', title: 'दादी और दवाइयों को संभालें', detail: 'दिल की दवाई और वॉकर साथ लें।', priority: 'now' as const, forWho: 'दादी (74)' },
          { id: 't3', title: 'आरव और मिलो को साथ रखें', detail: 'हाथ पकड़कर रखें और पट्टा बाँध लें।', priority: 'soon' as const, forWho: 'बच्चा व पालतू' },
        ],
      },
      de: {
        headline: 'Sofort zu Fuß auf höher gelegenes Gelände gehen.',
        summary: 'TESTSIMULATION: In flachen Küstengebieten drohen plötzliche Wellen. Auto stehen lassen und über 10 m steigen.',
        spoken: 'Test-Tsunamiwarnung. Sofort zu Fuß höheres Gelände aufsuchen. Nur Medikamente und Ausweise mitnehmen.',
        steps: [
          { id: 't1', title: 'Gefahrenzone sofort verlassen', detail: 'Zu Fuß bergauf gehen, Staus vermeiden.', priority: 'now' as const, forWho: 'Alle' },
          { id: 't2', title: 'Oma zuerst begleiten', detail: 'Herzmedikamente und Gehhilfe einpacken.', priority: 'now' as const, forWho: 'Dadi (74)' },
          { id: 't3', title: 'Aarav & Milo sichern', detail: 'An die Hand nehmen und Leine anlegen.', priority: 'soon' as const, forWho: 'Kind & Hund' },
        ],
      },
    };
    return t[lang];
  }

  if (mode === 'heat-test') {
    const h = {
      en: {
        headline: 'Stay indoors from 11:00–17:00 and hydrate every hour.',
        summary: 'TEST SIMULATION: Afternoon heat above 37°C poses dehydration risks for elderly adults, kids, and pets.',
        spoken: 'Test heatwave warning. Close sunny blinds, drink water every hour, and keep Grandma and Milo cool indoors.',
        steps: [
          { id: 'h1', title: 'Shade rooms & close blinds', detail: 'Keep hot midday air outside; air out after sunset.', priority: 'now' as const, forWho: 'Home' },
          { id: 'h2', title: 'Offer Grandma water hourly', detail: 'Thirst signals weaken with age during extreme heat.', priority: 'now' as const, forWho: 'Dadi (74)' },
          { id: 'h3', title: 'Skip midday asphalt walks', detail: 'Keep cool water ready for Aarav and Milo.', priority: 'soon' as const, forWho: 'Child & pet' },
        ],
      },
      hi: {
        headline: 'सुबह 11 से शाम 5 तक घर के अंदर रहें और हर घंटे पानी पिएँ।',
        summary: 'टेस्ट सिमुलेशन: 37°C से अधिक गर्मी में बुज़ुर्गों, बच्चों और पालतू जानवरों को लू से बचाएँ।',
        spoken: 'यह गर्मी की टेस्ट चेतावनी है। खिड़कियों के पर्दे बंद रखें और हर घंटे पानी और ओआरएस पिएँ।',
        steps: [
          { id: 'h1', title: 'कमरे को ठंडा रखें', detail: 'धूप वाली खिड़कियाँ बंद रखें।', priority: 'now' as const, forWho: 'पूरा घर' },
          { id: 'h2', title: 'दादी को हर घंटे पानी दें', detail: 'प्यास न लगने पर भी थोड़ा पानी पिलाएँ।', priority: 'now' as const, forWho: 'दादी (74)' },
          { id: 'h3', title: 'दोपहर में बाहर न निकलें', detail: 'बच्चे और मिलो को छाया में रखें।', priority: 'soon' as const, forWho: 'बच्चा व पालतू' },
        ],
      },
      de: {
        headline: 'Zwischen 11–17 Uhr drinnen bleiben und stündlich trinken.',
        summary: 'TESTSIMULATION: Über 37°C stellen ein Risiko für Ältere, Kinder und Haustiere dar.',
        spoken: 'Test-Hitzewarnung. Räume abdunkeln, regelmäßig Wasser trinken und Oma alle zwei Stunden fragen.',
        steps: [
          { id: 'h1', title: 'Rollläden schließen', detail: 'Erst nach Sonnenuntergang stoßlüften.', priority: 'now' as const, forWho: 'Wohnung' },
          { id: 'h2', title: 'Oma stündlich Wasser anbieten', detail: 'Durstgefühl lässt im Alter oft nach.', priority: 'now' as const, forWho: 'Dadi (74)' },
          { id: 'h3', title: 'Kein Mittagsspaziergang', detail: 'Heißer Asphalt verletzt Hundepfoten.', priority: 'soon' as const, forWho: 'Kind & Hund' },
        ],
      },
    };
    return h[lang];
  }

  // Default Flood Test Simulation
  const f = {
    en: {
      headline: 'Water may reach your street tonight. Move medicine & documents upstairs.',
      summary: 'TEST SIMULATION: Heavy rainfall is filling drains in Paderborn. Avoid basements and check on Grandma early.',
      spoken: 'Test flood warning for Paderborn. Water may reach low streets tonight. Move medicine and important documents upstairs now, stay out of basements, and check on Grandma.',
      steps: [
        { id: 'f1', title: 'Move meds & IDs upstairs', detail: 'Place prescriptions, passports, and chargers in a waterproof bag.', priority: 'now' as const, forWho: 'Dadi & Household' },
        { id: 'f2', title: 'Avoid basements & garages', detail: 'Water traps doors quickly and creates live electrical hazards.', priority: 'now' as const, forWho: 'Everyone' },
        { id: 'f3', title: 'Help Grandma move early', detail: 'Do not wait until water enters the street to assist mobility.', priority: 'soon' as const, forWho: 'Dadi (74)' },
        { id: 'f4', title: 'Keep water & pet gear by exit', detail: 'Prepare 27L sealed water, dry snacks, and Milo’s leash.', priority: 'prepare' as const, forWho: 'Aarav & Milo' },
      ],
    },
    hi: {
      headline: 'आज रात सड़क पर पानी भर सकता है। दवाइयाँ और कागज़ात ऊपर रखें।',
      summary: 'टेस्ट सिमुलेशन: भारी बारिश से नालियाँ भर रही हैं। बेसमेंट से दूर रहें और दादी की पहले मदद करें।',
      spoken: 'पडरबॉर्न के लिए टेस्ट बाढ़ चेतावनी। आज रात पानी आ सकता है। दवाइयाँ और ज़रूरी कागज़ात अभी ऊपर रखें और बेसमेंट में न जाएँ।',
      steps: [
        { id: 'f1', title: 'दवाइयाँ और कागज़ात ऊपर रखें', detail: 'पासपोर्ट, बीमे के कागज़ और दवाइयाँ वाटरप्रूफ बैग में रखें।', priority: 'now' as const, forWho: 'दादी व परिवार' },
        { id: 'f2', title: 'बेसमेंट से दूर रहें', detail: 'पानी भरने पर करंट का ख़तरा रहता है।', priority: 'now' as const, forWho: 'सभी सदस्य' },
        { id: 'f3', title: 'दादी को पहले सुरक्षित करें', detail: 'सड़क पर पानी आने का इंतज़ार न करें।', priority: 'soon' as const, forWho: 'दादी (74)' },
        { id: 'f4', title: 'पानी व पेट सामान तैयार रखें', detail: '27 लीटर पानी और मिलो का पट्टा दरवाज़े के पास रखें।', priority: 'prepare' as const, forWho: 'आरव व मिलो' },
      ],
    },
    de: {
      headline: 'Wasser könnte die Straße erreichen. Medikamente nach oben bringen.',
      summary: 'TESTSIMULATION: Starkregen füllt die Kanäle. Keller meiden und Oma frühzeitig unterstützen.',
      spoken: 'Test-Hochwasserwarnung für Paderborn. Bringen Sie Medikamente und Ausweise sofort nach oben und meiden Sie Keller.',
      steps: [
        { id: 'f1', title: 'Medikamente & Ausweise sichern', detail: 'Alles wasserdicht in ein oberes Stockwerk legen.', priority: 'now' as const, forWho: 'Dadi & Haushalt' },
        { id: 'f2', title: 'Keller & Tiefgaragen meiden', detail: 'Stromschlaggefahr und blockierte Türen bei Rückstau.', priority: 'now' as const, forWho: 'Alle' },
        { id: 'f3', title: 'Oma frühzeitig begleiten', detail: 'Nicht warten, bis Wasser auf der Straße steht.', priority: 'soon' as const, forWho: 'Dadi (74)' },
        { id: 'f4', title: 'Notvorrat an der Tür bereitstellen', detail: '27 L Trinkwasser, Snacks und Milos Leine packen.', priority: 'prepare' as const, forWho: 'Aarav & Milo' },
      ],
    },
  };
  return f[lang];
}
