import { Language } from './types';

export interface CopySet {
  brand: string;
  city: string;
  tabs: { now: string; prepare: string; family: string };
  modes: { live: string; flood: string; tsunami: string; heat: string };
  status: { testBadge: string; allClear: string; livePrefix: string; inWindow: string };
  actions: {
    officialText: string;
    openMap: string;
    sensors: string;
    whatToDo: string;
    call112: string;
    askVoice: string;
    listen: string;
    stop: string;
    offline: string;
    retry: string;
    close: string;
    done: string;
  };
  welcome: {
    eyebrow: string;
    title: string;
    subtitle: string;
    pickLanguage: string;
    homePeople: string;
    point1: string;
    point2: string;
    point3: string;
    cta: string;
  };
  prepare: {
    eyebrow: string;
    readySuffix: string;
    offlineCard: string;
    exportCsv: string;
    photoTitle: string;
    photoSub: string;
    choosePhoto: string;
    checkingPhoto: string;
    supplyList: string;
    ready: string;
    short: string;
    expires: string;
    seemsMissing: string;
  };
  family: {
    codePrefix: string;
    safeSuffix: string;
    needsHelpSuffix: string;
    syncNote: string;
    shareStatus: string;
    imSafe: string;
    needHelp: string;
    addMember: string;
    age: string;
  };
  settings: {
    title: string;
    appearance: string;
    system: string;
    light: string;
    dark: string;
    language: string;
    showWelcome: string;
    dataSource: string;
    safetyRule: string;
  };
}

export const COPY: Record<Language, CopySet> = {
  en: {
    brand: 'ClearAlert',
    city: 'Paderborn, Germany',
    tabs: { now: 'Now', prepare: 'Prepare', family: 'Family' },
    modes: { live: 'Live', flood: 'Flood test', tsunami: 'Tsunami test', heat: 'Heat test' },
    status: { testBadge: 'TEST SIMULATION', allClear: 'All clear', livePrefix: 'DWD Official', inWindow: 'in current window' },
    actions: {
      officialText: 'Official text',
      openMap: 'Safe map',
      sensors: 'Weather',
      whatToDo: 'What to do next',
      call112: 'Call 112',
      askVoice: 'Ask question',
      listen: 'Listen',
      stop: 'Stop',
      offline: 'Offline. Showing saved alert',
      retry: 'Retry',
      close: 'Done',
      done: 'Done',
    },
    welcome: {
      eyebrow: 'GLOBAL · US · DE',
      title: 'Official warnings, explained clearly in your language.',
      subtitle: 'ClearAlert reads live official alerts worldwide (US NWS, Germany DWD, UN/EC GDACS) and turns them into calm steps for your home.',
      pickLanguage: 'Choose your language',
      homePeople: 'Who lives at home',
      point1: 'Never invents warnings or predicts disasters.',
      point2: 'Shows the original official text one tap away.',
      point3: 'Works offline with saved steps and 112 numbers.',
      cta: 'Open ClearAlert',
    },
    prepare: {
      eyebrow: '72-HOUR RESERVE',
      readySuffix: 'ready',
      offlineCard: 'Offline card',
      exportCsv: 'Export CSV',
      photoTitle: 'Check supplies with a photo',
      photoSub: 'Pick a photo of your pantry shelf to list visible items and gaps for',
      choosePhoto: 'Choose photo',
      checkingPhoto: 'Checking photo...',
      supplyList: 'Supply list',
      ready: 'Ready',
      short: 'Short',
      expires: 'expires',
      seemsMissing: 'Seems missing',
    },
    family: {
      codePrefix: 'FAMILY CODE',
      safeSuffix: 'safe',
      needsHelpSuffix: 'needs help',
      syncNote: 'Saved on this phone now. Connect Supabase in .env to sync two phones live.',
      shareStatus: 'Share status',
      imSafe: 'I am safe',
      needHelp: 'I need help',
      addMember: 'Add person or pet',
      age: 'Age',
    },
    settings: {
      title: 'Settings',
      appearance: 'Appearance',
      system: 'System',
      light: 'Light',
      dark: 'Dark',
      language: 'Language',
      showWelcome: 'Show welcome screen',
      dataSource: 'Official source: DWD (BrightSky API), Open-Meteo, GloFAS, USGS.',
      safetyRule: 'Safety rule: Official alerts only. No invented predictions. Verified emergency numbers: 112, 110, 116117.',
    },
  },
  hi: {
    brand: 'ClearAlert',
    city: 'पडरबॉर्न, जर्मनी',
    tabs: { now: 'अभी', prepare: 'तैयारी', family: 'परिवार' },
    modes: { live: 'लाइव', flood: 'बाढ़ टेस्ट', tsunami: 'सुनामी टेस्ट', heat: 'गर्मी टेस्ट' },
    status: { testBadge: 'टेस्ट सिमुलेशन', allClear: 'स्थिति शांत है', livePrefix: 'सरकारी DWD', inWindow: 'शेष समय' },
    actions: {
      officialText: 'सरकारी सूचना',
      openMap: 'सुरक्षित नक्शा',
      sensors: 'सेंसर',
      whatToDo: 'अभी क्या करें',
      call112: '112 कॉल करें',
      askVoice: 'सवाल पूछें',
      listen: 'सुनें',
      stop: 'रोकें',
      offline: 'ऑफ़लाइन। सहेजी गई सूचना दिख रही है',
      retry: 'फिर कोशिश करें',
      close: 'बंद करें',
      done: 'पूर्ण',
    },
    welcome: {
      eyebrow: 'पडरबॉर्न, जर्मनी',
      title: 'सरकारी चेतावनियाँ, अब आपकी भाषा में सरल और शांत।',
      subtitle: 'ClearAlert जर्मनी की लाइव मौसम चेतावनियों को आपके परिवार के लिए स्पष्ट कदमों में बदलता है।',
      pickLanguage: 'अपनी भाषा चुनें',
      homePeople: 'घर के सदस्य',
      point1: 'कभी नकली चेतावनी या भविष्यवाणी नहीं बनाता।',
      point2: 'मूल सरकारी पाठ हमेशा एक टैप में उपलब्ध।',
      point3: 'ऑफ़लाइन होने पर भी सहेजी गई योजना और 112 नंबर मिलते हैं।',
      cta: 'ClearAlert खोलें',
    },
    prepare: {
      eyebrow: '72-घंटे का भंडार',
      readySuffix: 'तैयार',
      offlineCard: 'ऑफ़लाइन कार्ड',
      exportCsv: 'CSV निर्यात',
      photoTitle: 'फ़ोटो से सामान जाँचें',
      photoSub: 'अपने राशन शेल्फ़ की फ़ोटो चुनें। ClearAlert कमी बताएगा:',
      choosePhoto: 'फ़ोटो चुनें',
      checkingPhoto: 'जाँच हो रही है...',
      supplyList: 'सामान सूची',
      ready: 'तैयार',
      short: 'कमी',
      expires: 'समाप्ति',
      seemsMissing: 'यह कम लग रहा है',
    },
    family: {
      codePrefix: 'परिवार कोड',
      safeSuffix: 'सुरक्षित',
      needsHelpSuffix: 'को मदद चाहिए',
      syncNote: 'अभी इस फ़ोन पर सहेजा गया है। दो फ़ोन लाइव सिंक के लिए .env में Supabase जोड़ें।',
      shareStatus: 'स्थिति साझा करें',
      imSafe: 'मैं सुरक्षित हूँ',
      needHelp: 'मुझे मदद चाहिए',
      addMember: 'सदस्य जोड़ें',
      age: 'उम्र',
    },
    settings: {
      title: 'सेटिंग्स',
      appearance: 'दिखावट',
      system: 'सिस्टम',
      light: 'लाइट',
      dark: 'डार्क',
      language: 'भाषा',
      showWelcome: 'स्वागत स्क्रीन फिर देखें',
      dataSource: 'सरकारी स्रोत: DWD (BrightSky API), Open-Meteo, GloFAS, USGS।',
      safetyRule: 'सुरक्षा नियम: केवल सरकारी अलर्ट। सत्यापित नंबर: 112, 110, 116117।',
    },
  },
  de: {
    brand: 'ClearAlert',
    city: 'Paderborn, Deutschland',
    tabs: { now: 'Jetzt', prepare: 'Vorrat', family: 'Familie' },
    modes: { live: 'Live', flood: 'Flut-Test', tsunami: 'Tsunami-Test', heat: 'Hitze-Test' },
    status: { testBadge: 'TESTSIMULATION', allClear: 'Entwarnung', livePrefix: 'Amtlich DWD', inWindow: 'noch verbleibend' },
    actions: {
      officialText: 'Originaltext',
      openMap: 'Schutzkarte',
      sensors: 'Sensoren',
      whatToDo: 'Nächste Schritte',
      call112: '112 anrufen',
      askVoice: 'Frage stellen',
      listen: 'Anhören',
      stop: 'Stopp',
      offline: 'Offline. Gespeicherte Warnung wird gezeigt',
      retry: 'Erneut',
      close: 'Fertig',
      done: 'Fertig',
    },
    welcome: {
      eyebrow: 'PADERBORN, DEUTSCHLAND',
      title: 'Amtliche Warnungen, ruhig und klar in deiner Sprache.',
      subtitle: 'ClearAlert zeigt echte deutsche Wetterwarnungen und übersetzt sie in konkrete Schritte für deinen Haushalt.',
      pickLanguage: 'Sprache wählen',
      homePeople: 'Wer lebt im Haushalt',
      point1: 'Erfindet keine Warnungen und sagt keine Katastrophen voraus.',
      point2: 'Der amtliche Originaltext ist immer einen Tipp entfernt.',
      point3: 'Funktioniert auch offline mit gespeicherten Schritten und 112.',
      cta: 'ClearAlert öffnen',
    },
    prepare: {
      eyebrow: '72-STUNDEN-VORRAT',
      readySuffix: 'bereit',
      offlineCard: 'Offline-Karte',
      exportCsv: 'CSV exportieren',
      photoTitle: 'Vorrat per Foto prüfen',
      photoSub: 'Wähle ein Foto deines Vorratsregals. Fehlende Dinge für',
      choosePhoto: 'Foto wählen',
      checkingPhoto: 'Wird geprüft...',
      supplyList: 'Vorratsliste',
      ready: 'Bereit',
      short: 'Fehlt',
      expires: 'MHD',
      seemsMissing: 'Scheint zu fehlen',
    },
    family: {
      codePrefix: 'FAMILIENCODE',
      safeSuffix: 'sicher',
      needsHelpSuffix: 'braucht Hilfe',
      syncNote: 'Derzeit lokal gespeichert. Für Live-Sync auf zwei Handys Supabase in .env verbinden.',
      shareStatus: 'Status teilen',
      imSafe: 'Ich bin sicher',
      needHelp: 'Ich brauche Hilfe',
      addMember: 'Person hinzufügen',
      age: 'Alter',
    },
    settings: {
      title: 'Einstellungen',
      appearance: 'Erscheinungsbild',
      system: 'System',
      light: 'Hell',
      dark: 'Dunkel',
      language: 'Sprache',
      showWelcome: 'Willkommen erneut zeigen',
      dataSource: 'Amtliche Quellen: DWD (BrightSky API), Open-Meteo, GloFAS, USGS.',
      safetyRule: 'Sicherheitsregel: Nur amtliche Meldungen. Geprüfte Notrufe: 112, 110, 116117.',
    },
  },
};
