import { ActionStep, AlertMode, HouseholdMember, Language, LiveDwdAlert, Shelter, SupplyItem } from '../lib/types';

export interface RegionPreset {
  id: string;
  name: string;
  shortName: string;
  countryCode: string;
  lat: number;
  lon: number;
  primaryEmergency: string;
  sourceLabel: string;
  emergencyNumbers: { label: string; number: string; note: string }[];
}

export const REGION_PRESETS: RegionPreset[] = [
  {
    id: 'us-la',
    name: 'Los Angeles, USA',
    shortName: 'Los Angeles, US',
    countryCode: 'US',
    lat: 34.0522,
    lon: -118.2437,
    primaryEmergency: '911',
    sourceLabel: 'US National Weather Service',
    emergencyNumbers: [
      { label: 'Fire, rescue and police', number: '911', note: 'US-wide emergency' },
      { label: 'Crisis lifeline', number: '988', note: '24/7 mental health support' },
      { label: 'City services', number: '311', note: 'Local shelters and non-emergency' },
    ],
  },
  {
    id: 'us-nyc',
    name: 'New York, USA',
    shortName: 'New York, US',
    countryCode: 'US',
    lat: 40.7128,
    lon: -74.006,
    primaryEmergency: '911',
    sourceLabel: 'US National Weather Service',
    emergencyNumbers: [
      { label: 'Fire, rescue and police', number: '911', note: 'US-wide emergency' },
      { label: 'Crisis lifeline', number: '988', note: '24/7 mental health support' },
      { label: 'NYC services', number: '311', note: 'Local shelters and non-emergency' },
    ],
  },
  {
    id: 'de-pb',
    name: 'Paderborn, Germany',
    shortName: 'Paderborn, DE',
    countryCode: 'DE',
    lat: 51.7189,
    lon: 8.7575,
    primaryEmergency: '112',
    sourceLabel: 'DWD (BrightSky API)',
    emergencyNumbers: [
      { label: 'Fire, rescue and medical', number: '112', note: 'EU-wide emergency' },
      { label: 'Police', number: '110', note: 'Immediate police help' },
      { label: 'Medical on-call', number: '116117', note: 'Urgent non-emergency care' },
    ],
  },
  {
    id: 'in-mum',
    name: 'Mumbai, India',
    shortName: 'Mumbai, IN',
    countryCode: 'IN',
    lat: 19.076,
    lon: 72.8777,
    primaryEmergency: '112',
    sourceLabel: 'UN/EC GDACS + USGS',
    emergencyNumbers: [
      { label: 'National emergency', number: '112', note: 'India-wide emergency' },
      { label: 'Police', number: '100', note: 'Immediate police help' },
      { label: 'Ambulance', number: '108', note: 'Emergency medical response' },
    ],
  },
  {
    id: 'jp-tyo',
    name: 'Tokyo, Japan',
    shortName: 'Tokyo, JP',
    countryCode: 'JP',
    lat: 35.6762,
    lon: 139.6503,
    primaryEmergency: '119',
    sourceLabel: 'UN/EC GDACS + USGS',
    emergencyNumbers: [
      { label: 'Fire and ambulance', number: '119', note: 'Japan emergency medical/fire' },
      { label: 'Police', number: '110', note: 'Immediate police help' },
    ],
  },
];

export const PADERBORN = {
  name: 'Paderborn, Germany',
  shortName: 'Paderborn',
  lat: 51.7189,
  lon: 8.7575,
  ars: '057740000000',
  emergencyNumbers: [
    { label: 'Fire, rescue and medical', number: '112', note: 'EU-wide emergency' },
    { label: 'Police', number: '110', note: 'Immediate police help' },
    { label: 'Medical on-call', number: '116117', note: 'Urgent non-emergency care' },
  ],
};

export const INITIAL_MEMBERS: HouseholdMember[] = [
  { id: 'm1', name: 'Umang (You)', role: 'self', age: 26, note: 'Primary contact', status: 'safe', updatedAt: new Date().toISOString() },
  { id: 'm2', name: 'Grandmother', role: 'elderly', age: 74, note: 'Heart medicine, uses walker', status: 'pending', updatedAt: new Date().toISOString() },
  { id: 'm3', name: 'Child', role: 'child', age: 7, note: 'Spare clothes and water', status: 'safe', updatedAt: new Date().toISOString() },
  { id: 'm4', name: 'Dog', role: 'pet', age: 4, note: 'Leash and 3 days food', status: 'pending', updatedAt: new Date().toISOString() },
];

export const INITIAL_SUPPLIES: SupplyItem[] = [
  { id: 's1', name: 'Drinking water (sealed)', category: 'water', have: 18, target: 27, unit: 'L', expiresAt: '2027-09' },
  { id: 's2', name: 'Canned and dry food', category: 'food', have: 9, target: 18, unit: 'cans', expiresAt: '2027-06' },
  { id: 's3', name: 'Medicines and first aid', category: 'medical', have: 1, target: 2, unit: 'kits', expiresAt: '2027-03' },
  { id: 's4', name: 'Power bank and batteries', category: 'power', have: 1, target: 2, unit: 'units' },
  { id: 's5', name: 'Flashlight or headlamp', category: 'power', have: 2, target: 2, unit: 'pcs' },
  { id: 's6', name: 'Waterproof ID folder', category: 'documents', have: 1, target: 1, unit: 'folder' },
  { id: 's7', name: 'Pet food and spare leash', category: 'pets', have: 2, target: 3, unit: 'days' },
];

export const FALLBACK_SHELTERS: Shelter[] = [
  { id: 'pb-1', name: 'St. Vincenz-Krankenhaus', type: 'hospital', lat: 51.7204, lon: 8.7545, address: 'Am Busdorf 2, 33098 Paderborn', note: '24/7 emergency department', distanceKm: 0.3, etaMinWalk: 4 },
  { id: 'pb-3', name: 'Schutzenhof Paderborn', type: 'shelter', lat: 51.7248, lon: 8.7618, address: 'Schutzenplatz 1, 33102 Paderborn', note: 'Municipal gathering hall', distanceKm: 0.7, etaMinWalk: 9 },
  { id: 'pb-4', name: 'Bruderkrankenhaus St. Josef', type: 'hospital', lat: 51.7186, lon: 8.7676, address: 'Husener Str. 46, 33098 Paderborn', note: 'Hospital with backup power', distanceKm: 0.7, etaMinWalk: 9 },
  { id: 'pb-2', name: 'Feuerwehr Paderborn HQ', type: 'fire_station', lat: 51.7145, lon: 8.742, address: 'Breslauer Str. 36, 33098 Paderborn', note: 'Rescue and civil defense hub', distanceKm: 1.2, etaMinWalk: 14 },
];

export const TEST_SIMULATIONS: Record<Exclude<AlertMode, 'live'>, { title: string; source: string; officialText: string; minutes: number }> = {
  'flood-test': {
    title: 'TEST SIMULATION: Urban flood warning',
    source: 'DWD / NINA test sample',
    minutes: 90,
    officialText:
      'TEST SIMULATION, NOT AN ACTUAL EMERGENCY. Heavy rainfall expected above 45 mm in 3 hours with rising water in low-lying streets and basements in Paderborn. Avoid basements and underground garages. Move vulnerable people and essential medicines to upper floors.',
  },
  'tsunami-test': {
    title: 'TEST SIMULATION: Coastal wave advisory',
    source: 'Coastal warning test sample',
    minutes: 25,
    officialText:
      'TEST SIMULATION, NOT AN ACTUAL EMERGENCY. Simulated coastal sea-level advisory after an offshore earthquake. Move inland and above 10 m elevation on foot now. Do not wait to drive a car.',
  },
  'heat-test': {
    title: 'TEST SIMULATION: Extreme heat warning',
    source: 'DWD heat test sample',
    minutes: 180,
    officialText:
      'TEST SIMULATION, NOT AN ACTUAL EMERGENCY. Afternoon temperature forecast above 37 C with warm nights. Avoid strenuous outdoor activity between 11:00 and 17:00. Check on elderly relatives regularly.',
  },
};

export function getLocalizedPlan(
  mode: AlertMode,
  lang: Language,
  liveAlert: LiveDwdAlert | null
): { headline: string; summary: string; spoken: string; steps: ActionStep[] } {
  if (mode === 'live') {
    if (!liveAlert) {
      if (lang === 'hi') {
        return {
          headline: 'पडरबॉर्न में अभी कोई सरकारी चेतावनी नहीं है।',
          summary: 'शांत समय है। आप चाहें तो टेस्ट सिमुलेशन चलाकर योजना देख सकते हैं।',
          spoken: 'पडरबॉर्न में अभी कोई सक्रिय सरकारी चेतावनी नहीं है।',
          steps: [
            { id: 'c1', title: 'आपातकालीन पानी और राशन जांचें', detail: 'परिवार के लिए कम से कम 27 लीटर सीलबंद पानी तैयार रखें।', priority: 'prepare', forWho: 'पूरा परिवार' },
            { id: 'c2', title: 'पावर बैंक चार्ज रखें', detail: 'बैकअप बैटरी हमेशा 80% से ऊपर रखें।', priority: 'prepare', forWho: 'सभी' },
          ],
        };
      }
      if (lang === 'de') {
        return {
          headline: 'Keine aktiven Warnungen fur Paderborn.',
          summary: 'Alles ist ruhig. Nutze die Zeit fur einen kurzen Vorratscheck.',
          spoken: 'Derzeit gibt es keine aktiven amtlichen Warnungen fur Paderborn.',
          steps: [
            { id: 'c1', title: 'Trinkwasser und Vorrat prufen', detail: 'Halte mindestens 27 Liter Wasser fur 72 Stunden bereit.', priority: 'prepare', forWho: 'Haushalt' },
            { id: 'c2', title: 'Powerbank laden', detail: 'Ersatzakkus fur Stromausfalle voll geladen halten.', priority: 'prepare', forWho: 'Alle' },
          ],
        };
      }
      return {
        headline: 'No active warnings for Paderborn right now.',
        summary: 'Everything looks calm. Use a quiet moment to check water, medicine, and battery levels.',
        spoken: 'There are no active official warnings for Paderborn right now.',
        steps: [
          { id: 'c1', title: 'Check drinking water and food', detail: 'Keep at least 27 L of sealed water on hand for 72 hours.', priority: 'prepare', forWho: 'Household' },
          { id: 'c2', title: 'Top up your power bank', detail: 'Keep spare batteries charged above 80 percent.', priority: 'prepare', forWho: 'Everyone' },
        ],
      };
    }

    const evText = `${liveAlert.eventEn} ${liveAlert.headlineEn}`;
    const isThunderOrTornado = /thunderstorm|tornado|squall/i.test(evText);
    const isFlood = /flood|flash flood|tsunami|surge/i.test(evText);
    const isFire = /fire|smoke|red flag/i.test(evText);
    const isQuake = /earthquake|quake|seismic/i.test(evText);
    const isHeat = /heat|excessive/i.test(evText);
    const isWind = /wind|gale|storm/i.test(evText);
    const isIce = /icy|glatte|slip|snow|blizzard|freeze/i.test(evText);
    const shortHeadline = liveAlert.headlineEn.length > 78
      ? liveAlert.eventEn
      : liveAlert.headlineEn;
    if (lang === 'hi') {
      return {
        headline: isThunderOrTornado
          ? 'तेज़ तूफ़ान की चेतावनी: मज़बूत इमारत के अंदर रहें।'
          : isFlood
          ? 'बाढ़ की चेतावनी: निचले रास्तों और बेसमेंट से दूर रहें।'
          : isFire
          ? 'आग/धुएँ की चेतावनी: खिड़कियाँ बंद रखें और निकलने का रास्ता देखें।'
          : isQuake
          ? 'भूकंप की चेतावनी: सुरक्षित खुले या मज़बूत स्थान पर रहें।'
          : isWind
          ? 'तेज़ हवाओं की चेतावनी: बाहर रखी हल्की चीज़ें अंदर रखें।'
          : isIce
          ? 'फिसलन की चेतावनी: सड़क पर धीरे चलें और बुज़ुर्गों का ध्यान रखें।'
          : shortHeadline,
        summary: 'सरकारी मौसम व आपदा स्रोत से सीधी सूचना।',
        spoken: `${liveAlert.eventEn} की सरकारी चेतावनी है। ${liveAlert.instructionEn || 'स्थानीय आपातकालीन निर्देशों का पालन करें।'}`,
        steps: [
          { id: 'l1', title: isThunderOrTornado ? 'खिड़कियों से दूर अंदर रहें' : isFlood ? 'ऊँची जगह पर रहें' : isWind ? 'बाहर की ढीली चीज़ें सुरक्षित करें' : 'सरकारी निर्देश मानें', detail: liveAlert.instructionEn || 'स्थानीय आपातकालीन संदेश देखें।', priority: 'now', forWho: 'पूरा परिवार' },
          { id: 'l2', title: 'फ़ोन और पावर बैंक चार्ज रखें', detail: 'मौसम बिगड़ने पर बिजली जा सकती है।', priority: 'soon', forWho: 'सभी' },
          { id: 'l3', title: 'परिवार की हालचाल लें', detail: 'पुष्टि करें कि सभी सदस्य सुरक्षित घर के अंदर हैं।', priority: 'prepare', forWho: 'परिवार' },
        ],
      };
    }
    if (lang === 'de') {
      return {
        headline: isThunderOrTornado
          ? 'Unwetterwarnung: drinnen bleiben und Fenster meiden.'
          : isFlood
          ? 'Hochwasserwarnung: Keller und tiefe Strassen meiden.'
          : isWind
          ? 'Windboen gemeldet: lose Gegenstande jetzt sichern.'
          : isIce
          ? 'Glattewarnung: langsam gehen und Altere begleiten.'
          : liveAlert.headlineDe.length > 78 ? liveAlert.eventDe : liveAlert.headlineDe,
        summary: liveAlert.descriptionDe || liveAlert.headlineDe,
        spoken: `Amtliche Warnung. ${liveAlert.instructionDe || liveAlert.eventDe}`,
        steps: [
          { id: 'l1', title: isThunderOrTornado ? 'Weg von Fenstern bleiben' : isFlood ? 'Tiefe Bereiche meiden' : isWind ? 'Balkon und Garten sichern' : 'Amtliche Hinweise beachten', detail: liveAlert.instructionDe || 'Amtliche Hinweise beachten.', priority: 'now', forWho: 'Haushalt' },
          { id: 'l2', title: 'Handy und Powerbank laden', detail: 'Fur kurzfristige Storungen griffbereit halten.', priority: 'soon', forWho: 'Alle' },
          { id: 'l3', title: 'Kurz bei der Familie melden', detail: 'Prufen, ob alle sicher im Gebaude sind.', priority: 'prepare', forWho: 'Familie' },
        ],
      };
    }
    return {
      headline: isThunderOrTornado
        ? `${liveAlert.eventEn}. Shelter indoors away from windows.`
        : isFlood
        ? `${liveAlert.eventEn}. Avoid low roads and basements.`
        : isFire
        ? `${liveAlert.eventEn}. Close windows and prepare to leave if ordered.`
        : isQuake
        ? `${liveAlert.eventEn}. Check for damage and expect aftershocks.`
        : isHeat
        ? `${liveAlert.eventEn}. Stay cool and drink water regularly.`
        : isWind
        ? `${liveAlert.eventEn}. Bring loose outdoor items inside.`
        : isIce
        ? 'Icy roads warning. Take extra care outside.'
        : shortHeadline,
      summary: liveAlert.descriptionEn || liveAlert.headlineEn,
      spoken: `Official alert: ${liveAlert.eventEn}. ${liveAlert.instructionEn || 'Follow local emergency instructions.'}`,
      steps: [
        {
          id: 'l1',
          title: isThunderOrTornado
            ? 'Move away from windows'
            : isFlood
            ? 'Do not enter flood water'
            : isFire
            ? 'Keep bags by the exit'
            : isQuake
            ? 'Check gas and water lines'
            : isWind
            ? 'Secure balcony and yard items'
            : isIce
            ? 'Wear shoes with good grip'
            : 'Follow official safety guidance',
          detail:
            liveAlert.instructionEn ||
            (liveAlert.descriptionEn.length > 150
              ? `${liveAlert.descriptionEn.slice(0, 150).replace(/\s+\S*$/, '')}...`
              : liveAlert.descriptionEn) ||
            'Follow local safety instructions.',
          priority: 'now',
          forWho: 'Everyone',
        },
        { id: 'l2', title: 'Keep your phone charged', detail: 'Top up your power bank in case power drops.', priority: 'soon', forWho: 'Household' },
        { id: 'l3', title: 'Check in with family', detail: isIce ? 'Help older family avoid icy sidewalks.' : 'Confirm everyone is safely indoors.', priority: 'prepare', forWho: 'Family' },
      ],
    };
  }

  if (mode === 'tsunami-test') {
    const t = {
      en: {
        headline: 'Walk to higher ground now. Leave your car behind.',
        summary: 'TEST SIMULATION: Low coastal areas can flood suddenly. Move inland above 10 m on foot.',
        spoken: 'Test simulation. Leave low ground on foot now and bring medicine, IDs, and family members uphill.',
        steps: [
          { id: 't1', title: 'Leave low ground on foot', detail: 'Walk uphill away from water. Cars get stuck in traffic.', priority: 'now' as const, forWho: 'Everyone' },
          { id: 't2', title: 'Help Grandmother first', detail: 'Take heart medicine, glasses, and her walker.', priority: 'now' as const, forWho: 'Grandmother (74)' },
          { id: 't3', title: 'Keep child and dog close', detail: 'Hold hands and clip the leash before stepping out.', priority: 'soon' as const, forWho: 'Child and dog' },
        ],
      },
      hi: {
        headline: 'अभी पैदल ऊँची जगह जाएँ। गाड़ी छोड़ दें।',
        summary: 'टेस्ट सिमुलेशन: निचले तटीय इलाकों में पानी तेज़ी से बढ़ सकता है।',
        spoken: 'टेस्ट सिमुलेशन। तुरंत पैदल ऊँची जगह जाएँ और केवल दवाइयाँ व पहचान पत्र साथ लें।',
        steps: [
          { id: 't1', title: 'पैदल ऊँचाई पर निकलें', detail: 'पानी से दूर जाएँ। ट्रैफ़िक में गाड़ी फँस सकती है।', priority: 'now' as const, forWho: 'सभी' },
          { id: 't2', title: 'दादी की पहले मदद करें', detail: 'दवाइयाँ, चश्मा और वॉकर साथ लें।', priority: 'now' as const, forWho: 'दादी (74)' },
          { id: 't3', title: 'बच्चे और कुत्ते को साथ रखें', detail: 'बाहर निकलने से पहले पट्टा बाँधें।', priority: 'soon' as const, forWho: 'बच्चा व पालतू' },
        ],
      },
      de: {
        headline: 'Jetzt zu Fuss auf hohes Gelande gehen.',
        summary: 'TESTSIMULATION: Flache Kustengebiete konnen rasch uberflutet werden. Auto stehen lassen.',
        spoken: 'Testsimulation. Sofort zu Fuss bergauf gehen. Nur Medikamente und Ausweise mitnehmen.',
        steps: [
          { id: 't1', title: 'Tiefe Bereiche sofort verlassen', detail: 'Zu Fuss weg vom Wasser gehen, Staus vermeiden.', priority: 'now' as const, forWho: 'Alle' },
          { id: 't2', title: 'Oma zuerst begleiten', detail: 'Herzmedikamente und Gehhilfe einpacken.', priority: 'now' as const, forWho: 'Oma (74)' },
          { id: 't3', title: 'Kind und Hund sichern', detail: 'Hand halten und Leine anlegen.', priority: 'soon' as const, forWho: 'Kind und Hund' },
        ],
      },
    };
    return t[lang];
  }

  if (mode === 'heat-test') {
    const h = {
      en: {
        headline: 'Stay indoors from 11:00 to 17:00 and drink water hourly.',
        summary: 'TEST SIMULATION: Afternoon heat above 37 C puts older adults, kids, and pets at risk.',
        spoken: 'Test heat warning. Close sunny blinds, drink water every hour, and keep Grandmother indoors.',
        steps: [
          { id: 'h1', title: 'Close sunny blinds', detail: 'Keep hot air out until sunset.', priority: 'now' as const, forWho: 'Home' },
          { id: 'h2', title: 'Give Grandmother water hourly', detail: 'Offer small glasses even if she does not feel thirsty.', priority: 'now' as const, forWho: 'Grandmother (74)' },
          { id: 'h3', title: 'Skip midday walks', detail: 'Hot asphalt hurts paws and tires children fast.', priority: 'soon' as const, forWho: 'Child and dog' },
        ],
      },
      hi: {
        headline: 'सुबह 11 से शाम 5 तक अंदर रहें और हर घंटे पानी पिएँ।',
        summary: 'टेस्ट सिमुलेशन: 37°C से ऊपर गर्मी बुज़ुर्गों और बच्चों के लिए खतरनाक है।',
        spoken: 'टेस्ट गर्मी चेतावनी। खिड़कियाँ बंद रखें और हर घंटे पानी पिएँ।',
        steps: [
          { id: 'h1', title: 'धूप वाली खिड़कियाँ बंद करें', detail: 'शाम को सूरज ढलने के बाद ही हवा आने दें।', priority: 'now' as const, forWho: 'घर' },
          { id: 'h2', title: 'दादी को हर घंटे पानी दें', detail: 'प्यास न लगने पर भी थोड़ा पानी पिलाएँ।', priority: 'now' as const, forWho: 'दादी (74)' },
          { id: 'h3', title: 'दोपहर में बाहर न जाएँ', detail: 'गर्म सड़क पर कुत्ते को न घुमाएँ।', priority: 'soon' as const, forWho: 'बच्चा व पालतू' },
        ],
      },
      de: {
        headline: 'Zwischen 11 und 17 Uhr drinnen bleiben und viel trinken.',
        summary: 'TESTSIMULATION: Uber 37 C ist riskant fur Altere, Kinder und Haustiere.',
        spoken: 'Test-Hitzewarnung. Rollladen schliessen und jede Stunde Wasser trinken.',
        steps: [
          { id: 'h1', title: 'Sonnige Fenster abdunkeln', detail: 'Erst nach Sonnenuntergang luften.', priority: 'now' as const, forWho: 'Wohnung' },
          { id: 'h2', title: 'Oma jede Stunde Wasser geben', detail: 'Auch ohne Durst regelmassig trinken.', priority: 'now' as const, forWho: 'Oma (74)' },
          { id: 'h3', title: 'Mittagshitze draussen meiden', detail: 'Heisser Asphalt verletzt Hundepfoten.', priority: 'soon' as const, forWho: 'Kind und Hund' },
        ],
      },
    };
    return h[lang];
  }

  const f = {
    en: {
      headline: 'Water may reach low streets tonight. Move medicine and papers upstairs.',
      summary: 'TEST SIMULATION: Heavy rain is filling drains in Paderborn. Stay out of basements.',
      spoken: 'Test flood warning for Paderborn. Move medicine and important papers upstairs now. Stay out of basements and help Grandmother early.',
      steps: [
        { id: 'f1', title: 'Move medicine and papers upstairs', detail: 'Put prescriptions, IDs, and chargers in a waterproof bag on an upper floor.', priority: 'now' as const, forWho: 'Grandmother and household' },
        { id: 'f2', title: 'Stay out of basements and garages', detail: 'Rising water jams doors and carries electrical risk.', priority: 'now' as const, forWho: 'Everyone' },
        { id: 'f3', title: 'Help Grandmother early', detail: 'Do not wait until water reaches the street to move her safely.', priority: 'soon' as const, forWho: 'Grandmother (74)' },
        { id: 'f4', title: 'Set water and pet gear by the door', detail: 'Keep 27 L water, snacks, and the dog leash ready.', priority: 'prepare' as const, forWho: 'Child and dog' },
      ],
    },
    hi: {
      headline: 'आज रात सड़क पर पानी आ सकता है। दवाइयाँ और कागज़ात ऊपर रखें।',
      summary: 'टेस्ट सिमुलेशन: भारी बारिश से नालियाँ भर रही हैं। बेसमेंट से दूर रहें।',
      spoken: 'पडरबॉर्न के लिए टेस्ट बाढ़ चेतावनी। दवाइयाँ और कागज़ात ऊपर रखें, बेसमेंट में न जाएँ, और दादी की पहले मदद करें।',
      steps: [
        { id: 'f1', title: 'दवाइयाँ और कागज़ात ऊपर रखें', detail: 'वाटरप्रूफ बैग में पहचान पत्र, दवाई और चार्जर ऊपरी मंज़िल पर रखें।', priority: 'now' as const, forWho: 'दादी व परिवार' },
        { id: 'f2', title: 'बेसमेंट से दूर रहें', detail: 'पानी भरने पर करंट और दरवाज़ा बंद होने का खतरा रहता है।', priority: 'now' as const, forWho: 'सभी' },
        { id: 'f3', title: 'दादी को पहले सुरक्षित करें', detail: 'सड़क पर पानी आने का इंतज़ार न करें।', priority: 'soon' as const, forWho: 'दादी (74)' },
        { id: 'f4', title: 'पानी व पालतू सामान दरवाज़े पर रखें', detail: '27 लीटर पानी और कुत्ते का पट्टा तैयार रखें।', priority: 'prepare' as const, forWho: 'बच्चा व पालतू' },
      ],
    },
    de: {
      headline: 'Wasser konnte heute Nacht tiefe Strassen erreichen. Medikamente nach oben.',
      summary: 'TESTSIMULATION: Starkregen fullt die Kanale in Paderborn. Keller meiden.',
      spoken: 'Test-Hochwasserwarnung fur Paderborn. Medikamente und Ausweise nach oben bringen und Keller meiden.',
      steps: [
        { id: 'f1', title: 'Medikamente und Ausweise sichern', detail: 'Alles wasserdicht in ein oberes Stockwerk legen.', priority: 'now' as const, forWho: 'Oma und Haushalt' },
        { id: 'f2', title: 'Keller und Tiefgaragen meiden', detail: 'Steigendes Wasser blockiert Turen und fuhrt Strom.', priority: 'now' as const, forWho: 'Alle' },
        { id: 'f3', title: 'Oma fruhzeitig helfen', detail: 'Nicht warten, bis Wasser auf der Strasse steht.', priority: 'soon' as const, forWho: 'Oma (74)' },
        { id: 'f4', title: 'Wasser und Leine griffbereit legen', detail: '27 L Trinkwasser, Snacks und Hundeleine packen.', priority: 'prepare' as const, forWho: 'Kind und Hund' },
      ],
    },
  };
  return f[lang];
}
