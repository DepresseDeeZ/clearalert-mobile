import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { GoogleGenAI } from '@google/genai';

const app = express();
const PORT = Number(process.env.PORT || 3001);
const TEXT_MODEL = 'gemini-helium';
const TTS_MODEL = 'gemini-3.8-flash-tts';

app.use(cors());
app.use(express.json({ limit: '10mb' }));

const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 10);
const ai = hasGeminiKey ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY.trim() }) : null;

const PADERBORN_SHELTERS = [
  {
    id: 'pb-1',
    name: 'St. Vincenz-Krankenhaus Paderborn',
    type: 'hospital',
    lat: 51.7204,
    lon: 8.7545,
    address: 'Am Busdorf 2, 33098 Paderborn',
    note: '24/7 Emergency department & elevated facility',
  },
  {
    id: 'pb-2',
    name: 'Feuerwehr Paderborn (Hauptwache)',
    type: 'fire_station',
    lat: 51.7145,
    lon: 8.742,
    address: 'Breslauer Str. 36, 33098 Paderborn',
    note: 'Civil defense & emergency dispatch hub',
  },
  {
    id: 'pb-3',
    name: 'Schützenhof Paderborn',
    type: 'shelter',
    lat: 51.7248,
    lon: 8.7618,
    address: 'Schützenplatz 1, 33102 Paderborn',
    note: 'Municipal high-capacity gathering hall',
  },
  {
    id: 'pb-4',
    name: 'Brüderkrankenhaus St. Josef',
    type: 'hospital',
    lat: 51.7186,
    lon: 8.7676,
    address: 'Husener Str. 46, 33098 Paderborn',
    note: 'Emergency medical center with backup power',
  },
];

function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (v) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// NOAA Heat Index (Rothfusz multiple-regression approximation)
function computeHeatIndexC(tempC, rh) {
  const T = (tempC * 9) / 5 + 32;
  if (T < 80) return Number(tempC.toFixed(1));
  const R = Math.max(0, Math.min(100, rh));
  const HI_F =
    -42.379 +
    2.04901523 * T +
    10.14333127 * R -
    0.22475541 * T * R -
    0.00683783 * T * T -
    0.05481717 * R * R +
    0.00122874 * T * T * R +
    0.00085282 * T * R * R -
    0.00000199 * T * T * R * R;
  return Number((((HI_F - 32) * 5) / 9).toFixed(1));
}

// Antecedent Precipitation Index: API_d = k * API_{d-1} + P_d (k = 0.85 decay)
function computeAntecedentPrecipIndex(dailyPrecipArr, decay = 0.85) {
  let api = 0;
  for (const p of dailyPrecipArr) {
    api = api * decay + (Number(p) || 0);
  }
  return Number(api.toFixed(1));
}

function safeJsonParse(text) {
  if (!text) return null;
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    return null;
  }
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    geminiConfigured: hasGeminiKey,
    textModel: TEXT_MODEL,
    ttsModel: TTS_MODEL,
    officialSource: 'DWD / BrightSky + Open-Meteo Flood (GloFAS)',
    timestamp: new Date().toISOString(),
  });
});

// REAL LIVE GERMANY OFFICIAL ALERTS (DWD via BrightSky)
app.get('/api/official-alerts', async (req, res) => {
  const lat = Number(req.query.lat ?? 51.7189);
  const lon = Number(req.query.lon ?? 8.7575);

  try {
    const resp = await fetch(`https://api.brightsky.dev/alerts?lat=${lat}&lon=${lon}`, {
      signal: AbortSignal.timeout(6500),
    });
    if (!resp.ok) {
      return res.json({ source: 'DWD (BrightSky unavailable)', location: 'Paderborn', alerts: [] });
    }
    const data = await resp.json();
    const alerts = (data.alerts || []).map((a) => ({
      id: String(a.id || a.alert_id),
      eventEn: a.event_en || a.event_de || 'Official Weather Alert',
      eventDe: a.event_de || a.event_en || 'Amtliche Warnung',
      headlineEn: a.headline_en || a.headline_de || 'Official DWD Warning',
      headlineDe: a.headline_de || a.headline_en || 'Amtliche Warnung',
      descriptionEn: a.description_en || a.description_de || '',
      descriptionDe: a.description_de || a.description_en || '',
      instructionEn: a.instruction_en || a.instruction_de || '',
      instructionDe: a.instruction_de || a.instruction_en || '',
      severity: a.severity || 'minor',
      urgency: a.urgency || 'expected',
      onset: a.onset || a.effective || new Date().toISOString(),
      expires: a.expires || new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
      status: a.status || 'actual',
    }));

    res.json({
      source: 'DWD Official Alerts (via BrightSky API)',
      location: data.location?.name || 'Stadt Paderborn',
      district: data.location?.district || 'Paderborn',
      fetchedAt: new Date().toISOString(),
      alerts,
    });
  } catch (err) {
    res.json({
      source: 'DWD Official Alerts (offline fallback)',
      location: 'Paderborn',
      fetchedAt: new Date().toISOString(),
      alerts: [],
      error: String(err),
    });
  }
});

// LIVE WEATHER + GLOFAS FLOOD DISCHARGE + USGS SEISMIC + PHYSICS RISK MODEL
app.get('/api/live-hazards', async (req, res) => {
  const lat = Number(req.query.lat ?? 51.7189);
  const lon = Number(req.query.lon ?? 8.7575);

  try {
    const startTime = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&past_days=5&forecast_days=3&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,wind_speed_10m,wind_gusts_10m&daily=precipitation_sum,temperature_2m_max,wind_speed_10m_max&timezone=auto`;
    const floodUrl = `https://flood-api.open-meteo.com/v1/flood?latitude=${lat}&longitude=${lon}&daily=river_discharge,river_discharge_mean&forecast_days=7`;
    const usgsUrl = `https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&starttime=${encodeURIComponent(startTime)}&minmagnitude=2.5&latitude=${lat}&longitude=${lon}&maxradiuskm=600&orderby=time&limit=5`;

    const [weatherRes, floodRes, usgsRes] = await Promise.allSettled([
      fetch(weatherUrl, { signal: AbortSignal.timeout(6500) }).then((r) => (r.ok ? r.json() : null)),
      fetch(floodUrl, { signal: AbortSignal.timeout(6500) }).then((r) => (r.ok ? r.json() : null)),
      fetch(usgsUrl, { signal: AbortSignal.timeout(6500) }).then((r) => (r.ok ? r.json() : null)),
    ]);

    const weather = weatherRes.status === 'fulfilled' ? weatherRes.value : null;
    const flood = floodRes.status === 'fulfilled' ? floodRes.value : null;
    const usgs = usgsRes.status === 'fulfilled' ? usgsRes.value : null;

    const current = weather?.current || {
      temperature_2m: 4.0,
      apparent_temperature: -1.5,
      relative_humidity_2m: 82,
      precipitation: 0.2,
      wind_speed_10m: 22,
      wind_gusts_10m: 48,
    };

    const dailyPrecip = weather?.daily?.precipitation_sum || [2, 4, 3, 5, 10, 6];
    const apiScoreMm = computeAntecedentPrecipIndex(dailyPrecip.slice(0, 6), 0.85);
    const heatIndexC = computeHeatIndexC(current.temperature_2m, current.relative_humidity_2m);

    const dischargeArr = flood?.daily?.river_discharge || [];
    const dischargeMeanArr = flood?.daily?.river_discharge_mean || [];
    const riverDischarge = dischargeArr[0] ?? 0.42;
    const riverDischargeMean = dischargeMeanArr[0] ?? 0.41;
    const riverRatio = riverDischargeMean > 0 ? Number((riverDischarge / riverDischargeMean).toFixed(2)) : 1;

    const earthquakes = (usgs?.features || []).map((f) => ({
      id: f.id,
      mag: Number((f.properties?.mag ?? 0).toFixed(1)),
      place: f.properties?.place || 'Nearby region',
      time: f.properties?.time ? new Date(f.properties.time).toISOString() : new Date().toISOString(),
      distanceKm: Math.round(
        haversineKm(lat, lon, f.geometry?.coordinates?.[1] ?? lat, f.geometry?.coordinates?.[0] ?? lon)
      ),
    }));

    // Deterministic Statistical Risk Index (NOT an official warning!)
    const floodRisk = Math.min(35, Math.round(apiScoreMm * 0.8 + Math.max(0, (riverRatio - 1) * 20)));
    const heatRisk = heatIndexC >= 27 ? Math.min(25, Math.round((heatIndexC - 26) * 2.4)) : 0;
    const windRisk = Math.min(25, Math.round(Math.max(0, current.wind_gusts_10m - 30) * 0.5));
    const maxMag = earthquakes.reduce((m, q) => Math.max(m, q.mag), 0);
    const seismicRisk = maxMag >= 4.0 ? Math.min(15, Math.round((maxMag - 3.5) * 6)) : maxMag >= 2.5 ? 4 : 0;
    const riskIndex = Math.min(100, Math.max(5, floodRisk + heatRisk + windRisk + seismicRisk));

    // Example tsunami physics: shallow-water wave speed c = sqrt(g * h) at h = 4000m deep ocean
    const tsunamiSpeedMs = Math.sqrt(9.81 * 4000);
    const tsunamiSpeedKmh = Math.round(tsunamiSpeedMs * 3.6);

    res.json({
      fetchedAt: new Date().toISOString(),
      sources: {
        weather: weather ? 'Open-Meteo Live' : 'Fallback',
        flood: flood ? 'Open-Meteo Flood (GloFAS)' : 'Fallback',
        seismic: usgs ? 'USGS Earthquake Feed' : 'Unavailable',
      },
      weather: {
        temperatureC: current.temperature_2m,
        apparentC: current.apparent_temperature,
        humidityPct: current.relative_humidity_2m,
        precipitationMm: current.precipitation,
        windKmh: current.wind_speed_10m,
        gustsKmh: current.wind_gusts_10m,
        heatIndexC,
      },
      hydrology: {
        antecedentPrecipIndexMm: apiScoreMm,
        riverDischargeM3s: riverDischarge,
        riverDischargeMeanM3s: riverDischargeMean,
        riverRatio,
        dischargeForecast7d: dischargeArr,
      },
      physicsReference: {
        tsunamiDeepWaterSpeedKmh: tsunamiSpeedKmh,
        formula: 'c = sqrt(g * h), API_d = 0.85 * API_{d-1} + P_d, NOAA Rothfusz Heat Index',
      },
      earthquakes,
      riskModel: {
        index: riskIndex,
        level: riskIndex >= 65 ? 'elevated' : riskIndex >= 35 ? 'moderate' : 'low',
        breakdown: { floodRisk, heatRisk, windRisk, seismicRisk },
        disclaimer: 'Statistical Risk Model — Not an Official Warning. ClearAlert never predicts earthquakes or invents alerts.',
      },
    });
  } catch (err) {
    res.status(500).json({ error: 'Live hazard fetch failed', detail: String(err) });
  }
});

app.get('/api/shelters', async (req, res) => {
  const lat = Number(req.query.lat ?? 51.7189);
  const lon = Number(req.query.lon ?? 8.7575);

  try {
    const query = `[out:json][timeout:6];(
      node["amenity"="hospital"](around:4500,${lat},${lon});
      node["amenity"="fire_station"](around:4500,${lat},${lon});
      node["amenity"="shelter"](around:4500,${lat},${lon});
    );out body 10;`;
    const resp = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `data=${encodeURIComponent(query)}`,
      signal: AbortSignal.timeout(5500),
    });
    if (resp.ok) {
      const data = await resp.json();
      const mapped = (data.elements || [])
        .filter((el) => el.tags?.name)
        .map((el) => {
          const dist = haversineKm(lat, lon, el.lat, el.lon);
          const type = el.tags.amenity === 'hospital' ? 'hospital' : el.tags.amenity === 'fire_station' ? 'fire_station' : 'shelter';
          return {
            id: `osm-${el.id}`,
            name: el.tags.name,
            type,
            lat: el.lat,
            lon: el.lon,
            address: [el.tags['addr:street'], el.tags['addr:housenumber']].filter(Boolean).join(' ') || `${dist.toFixed(1)} km away`,
            note: 'OpenStreetMap verified facility',
            distanceKm: Number(dist.toFixed(2)),
            etaMinWalk: Math.max(2, Math.round(dist * 12)),
          };
        })
        .sort((a, b) => a.distanceKm - b.distanceKm)
        .slice(0, 6);
      if (mapped.length >= 2) {
        return res.json({ source: 'OpenStreetMap Live', shelters: mapped });
      }
    }
  } catch {
    // fallback below
  }

  const shelters = PADERBORN_SHELTERS.map((s) => {
    const dist = haversineKm(lat, lon, s.lat, s.lon);
    return {
      ...s,
      distanceKm: Number(dist.toFixed(2)),
      etaMinWalk: Math.max(2, Math.round(dist * 12)),
    };
  }).sort((a, b) => a.distanceKm - b.distanceKm);

  res.json({ source: 'Verified Paderborn Directory', shelters });
});

app.post('/api/translate-alert', async (req, res) => {
  const { alertText, title, source, isTest, profile, language } = req.body || {};
  if (!alertText) return res.status(400).json({ error: 'Missing alertText' });
  const langLabel = language === 'hi' ? 'Hindi (Devanagari script)' : language === 'de' ? 'German' : 'English';

  if (!ai) {
    return res.json({ mode: 'demo', model: 'local-deterministic-engine' });
  }

  try {
    const prompt = `You are ClearAlert, a calm public safety translator.
STRICT SAFETY RULE: NEVER predict disasters or invent warnings. ONLY explain the official alert below.
Language: ${langLabel}.
Alert Title: ${title}
Official Source: ${source}
Is Test Simulation: ${isTest ? 'YES' : 'NO'}
Official Raw Text: ${alertText}
Household: ${JSON.stringify(profile)}

Return JSON:
{
  "headline": "Short clear headline in ${langLabel}",
  "plainSummary": "2 calm sentences for this household",
  "spokenScript": "20-second natural spoken script in ${langLabel}",
  "steps": [
    { "id": "s1", "title": "3-6 word action", "detail": "Concrete instruction", "priority": "now" | "soon" | "prepare", "forWho": "member" }
  ]
}`;

    const response = await ai.interactions.create({
      model: TEXT_MODEL,
      input: prompt,
      response_format: { type: 'text', mime_type: 'application/json' },
    });
    const parsed = safeJsonParse(response.output_text);
    if (!parsed?.steps) return res.status(502).json({ error: 'Invalid Gemini JSON' });
    res.json({ mode: 'live-gemini', model: TEXT_MODEL, result: parsed });
  } catch (err) {
    res.status(502).json({ error: 'Gemini translation failed', detail: String(err) });
  }
});

app.post('/api/audit-stock-photo', async (req, res) => {
  const { imageBase64, mimeType, householdCount, language } = req.body || {};
  const langLabel = language === 'hi' ? 'Hindi (Devanagari)' : language === 'de' ? 'German' : 'English';

  if (!ai || !imageBase64 || imageBase64 === 'demo') {
    return res.json({
      mode: 'demo',
      model: 'local-vision-demo',
      result: {
        summary:
          language === 'hi'
            ? 'डेमो स्कैन पूरा: लाइव फ़ोटो पहचान के लिए .env में GEMINI_API_KEY जोड़ें।'
            : language === 'de'
            ? 'Demo-Scan abgeschlossen: Für echte KI-Fotoanalyse GEMINI_API_KEY in .env setzen.'
            : 'Demo scan complete: add GEMINI_API_KEY in .env for live Gemini Vision pantry recognition.',
        detected: [
          { name: 'Drinking Water', estimatedQty: 6, unit: 'L', category: 'water' },
          { name: 'Canned Food', estimatedQty: 4, unit: 'cans', category: 'food' },
          { name: 'First-Aid Kit', estimatedQty: 1, unit: 'kit', category: 'medical' },
        ],
        recommendations: [
          `Add ${Math.max(3, (householdCount || 3) * 9 - 6)}L more sealed water for a 72-hour reserve.`,
          'Verify flashlight batteries & power bank charge monthly.',
          'Check prescription medicine expiry dates.',
        ],
      },
    });
  }

  try {
    const cleanB64 = imageBase64.replace(/^data:[^;]+;base64,/, '');
    const response = await ai.interactions.create({
      model: TEXT_MODEL,
      input: [
        { type: 'image', mime_type: mimeType || 'image/jpeg', data: cleanB64 },
        {
          type: 'text',
          text: `Inspect this household pantry/emergency kit photo for ${householdCount || 3} people. Respond ONLY in JSON in ${langLabel}: { "summary": "...", "detected": [{ "name": "...", "estimatedQty": 2, "unit": "L|cans|kit|pcs", "category": "water|food|medical|power|documents|pets" }], "recommendations": ["...", "..."] }`,
        },
      ],
      response_format: { type: 'text', mime_type: 'application/json' },
    });
    const parsed = safeJsonParse(response.output_text);
    if (!parsed) return res.status(502).json({ error: 'Invalid Vision JSON' });
    res.json({ mode: 'live-gemini', model: TEXT_MODEL, result: parsed });
  } catch (err) {
    res.status(502).json({ error: 'Vision audit failed', detail: String(err) });
  }
});

// Gemini 3.8 Flash TTS endpoint (falls back cleanly to device expo-speech when no key)
app.post('/api/tts', async (req, res) => {
  const { text, language } = req.body || {};
  if (!text) return res.status(400).json({ error: 'Missing text' });
  if (!ai) {
    return res.json({ mode: 'device-speech', message: 'Using native expo-speech offline voice.' });
  }

  try {
    const response = await ai.interactions.create({
      model: TTS_MODEL,
      input: [
        {
          type: 'text',
          text,
          annotations: [{ type: 'speech_metadata', style: 'calm, clear, reassuring public safety announcer' }],
        },
      ],
      response_modalities: ['audio'],
    });
    if (response.output_audio?.data) {
      return res.json({
        mode: 'live-gemini-tts',
        model: TTS_MODEL,
        mimeType: response.output_audio.mime_type || 'audio/wav',
        audioBase64: response.output_audio.data,
        language,
      });
    }
    res.json({ mode: 'device-speech' });
  } catch {
    res.json({ mode: 'device-speech' });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`ClearAlert Mobile API listening on http://localhost:${PORT} (Gemini live: ${hasGeminiKey})`);
});
