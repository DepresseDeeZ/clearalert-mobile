import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { GoogleGenAI } from '@google/genai';

const app = express();
const PORT = Number(process.env.PORT || 3001);
const TEXT_MODEL = 'gemini-3.5-flash-lite';
const TTS_MODEL = 'gemini-3.8-flash-lite-tts';
const FAST_GEN_CONFIG = { thinking_level: 'minimal' };
const NWS_HEADERS = {
  'User-Agent': 'ClearAlertGlobal/2.0 (hackathon-demo@clearalert.local)',
  Accept: 'application/geo+json',
};

function isUSCoords(lat, lon) {
  return lat >= 18 && lat <= 72 && lon >= -180 && lon <= -64;
}

function isGermanyCoords(lat, lon) {
  return lat >= 47 && lat <= 55.5 && lon >= 5.5 && lon <= 15.5;
}

app.use(cors());
app.use(express.json({ limit: '12mb' }));

const GEMINI_KEY = (process.env.GEMINI_API_KEY || '').trim();
const MAPS_KEY = (process.env.GOOGLE_MAPS_API_KEY || '').trim();
const hasGeminiKey = GEMINI_KEY.length > 10;
const hasMapsKey = MAPS_KEY.length > 10;
const ai = hasGeminiKey ? new GoogleGenAI({ apiKey: GEMINI_KEY }) : null;
const aiBeta = hasGeminiKey
  ? new GoogleGenAI({ apiKey: GEMINI_KEY, httpOptions: { apiVersion: 'v1beta' } })
  : null;

const PADERBORN_SHELTERS = [
  {
    id: 'pb-1',
    name: 'St. Vincenz-Krankenhaus Paderborn',
    type: 'hospital',
    lat: 51.7204,
    lon: 8.7545,
    address: 'Am Busdorf 2, 33098 Paderborn',
    note: '24/7 emergency department on elevated ground',
  },
  {
    id: 'pb-3',
    name: 'Schutzenhof Paderborn',
    type: 'shelter',
    lat: 51.7248,
    lon: 8.7618,
    address: 'Schutzenplatz 1, 33102 Paderborn',
    note: 'Large municipal gathering hall',
  },
  {
    id: 'pb-4',
    name: 'Bruderkrankenhaus St. Josef',
    type: 'hospital',
    lat: 51.7186,
    lon: 8.7676,
    address: 'Husener Str. 46, 33098 Paderborn',
    note: 'Emergency medical center with backup power',
  },
  {
    id: 'pb-2',
    name: 'Feuerwehr Paderborn (Hauptwache)',
    type: 'fire_station',
    lat: 51.7145,
    lon: 8.742,
    address: 'Breslauer Str. 36, 33098 Paderborn',
    note: 'Rescue and civil defense coordination hub',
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
    googleMapsConfigured: hasMapsKey,
    textModel: TEXT_MODEL,
    ttsModel: TTS_MODEL,
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/official-alerts', async (req, res) => {
  const lat = Number(req.query.lat ?? 51.7189);
  const lon = Number(req.query.lon ?? 8.7575);

  try {
    // 1. United States: Official NOAA / National Weather Service API (free, no key)
    if (isUSCoords(lat, lon)) {
      const resp = await fetch(`https://api.weather.gov/alerts/active?point=${lat.toFixed(4)},${lon.toFixed(4)}`, {
        headers: NWS_HEADERS,
        signal: AbortSignal.timeout(5500),
      });
      if (!resp.ok) {
        return res.status(502).json({ error: 'US NWS alert feed returned non-OK status', alerts: [] });
      }
      const data = await resp.json();
      const alerts = (data.features || []).slice(0, 8).map((f) => {
        const p = f.properties || {};
        return {
          id: String(f.id || p.id || Math.random()),
          eventEn: p.event || 'NWS Weather Alert',
          eventDe: p.event || 'NWS Wetterwarnung',
          headlineEn: p.headline || p.event || 'Official US NWS warning',
          headlineDe: p.headline || p.event || 'Amtliche US-NWS-Warnung',
          descriptionEn: p.description || '',
          descriptionDe: p.description || '',
          instructionEn: p.instruction || '',
          instructionDe: p.instruction || '',
          severity: String(p.severity || 'moderate').toLowerCase(),
          urgency: String(p.urgency || 'expected').toLowerCase(),
          onset: p.onset || p.effective || new Date().toISOString(),
          expires: p.expires || new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
          status: String(p.status || 'actual').toLowerCase(),
        };
      });
      return res.json({
        source: 'US National Weather Service (api.weather.gov)',
        region: 'US',
        location: data.features?.[0]?.properties?.areaDesc || `${lat.toFixed(2)}, ${lon.toFixed(2)}`,
        fetchedAt: new Date().toISOString(),
        alerts,
      });
    }

    // 2. Germany: Official DWD / BBK NINA alerts via BrightSky
    if (isGermanyCoords(lat, lon)) {
      const resp = await fetch(`https://api.brightsky.dev/alerts?lat=${lat}&lon=${lon}`, {
        signal: AbortSignal.timeout(5500),
      });
      if (!resp.ok) {
        return res.status(502).json({ error: 'DWD BrightSky returned non-OK status', alerts: [] });
      }
      const data = await resp.json();
      const alerts = (data.alerts || []).map((a) => ({
        id: String(a.id || a.alert_id),
        eventEn: a.event_en || a.event_de || 'Official weather warning',
        eventDe: a.event_de || a.event_en || 'Amtliche Warnung',
        headlineEn: a.headline_en || a.headline_de || 'Official DWD warning',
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

      return res.json({
        source: 'DWD (BrightSky API)',
        region: 'DE',
        location: data.location?.name || 'Stadt Paderborn',
        fetchedAt: new Date().toISOString(),
        alerts,
      });
    }

    // 3. Rest of World: UN/EC GDACS + USGS Earthquakes nearby
    const startTime = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
    const [gdacsRes, usgsRes] = await Promise.allSettled([
      fetch('https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH?eventlist=EQ;FL;TC;WF;VO&limit=10', {
        signal: AbortSignal.timeout(5500),
      }).then((r) => (r.ok ? r.json() : null)),
      fetch(`https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&starttime=${encodeURIComponent(startTime)}&minmagnitude=4.0&latitude=${lat}&longitude=${lon}&maxradiuskm=800&orderby=time&limit=5`, {
        signal: AbortSignal.timeout(5500),
      }).then((r) => (r.ok ? r.json() : null)),
    ]);

    const alerts = [];
    const gdacsFeatures = gdacsRes.status === 'fulfilled' ? gdacsRes.value?.features || [] : [];
    for (const f of gdacsFeatures) {
      const coords = f.geometry?.coordinates;
      if (Array.isArray(coords) && coords.length >= 2) {
        const dist = haversineKm(lat, lon, coords[1], coords[0]);
        if (dist <= 900) {
          const p = f.properties || {};
          const level = String(p.alertlevel || 'Green').toLowerCase();
          alerts.push({
            id: `gdacs-${p.eventid || Math.random()}`,
            eventEn: p.name || p.eventtype || 'Global disaster alert',
            eventDe: p.name || p.eventtype || 'Globale Katastrophenwarnung',
            headlineEn: `${p.name || 'GDACS Alert'} (${p.alertlevel || 'Info'})`,
            headlineDe: `${p.name || 'GDACS Warnung'} (${p.alertlevel || 'Info'})`,
            descriptionEn: `${p.htmldescription || p.description || p.name || ''} (${Math.round(dist)} km away)`.replace(/<[^>]+>/g, ''),
            descriptionDe: `${p.htmldescription || p.description || p.name || ''} (${Math.round(dist)} km entfernt)`.replace(/<[^>]+>/g, ''),
            instructionEn: 'Monitor local civil defense guidance and keep emergency contacts ready.',
            instructionDe: 'Lokale Behördenhinweise beachten und Notfallkontakte bereithalten.',
            severity: level === 'red' ? 'severe' : level === 'orange' ? 'moderate' : 'minor',
            urgency: level === 'red' ? 'immediate' : 'expected',
            onset: p.fromdate || new Date().toISOString(),
            expires: p.todate || new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString(),
            status: 'actual',
          });
        }
      }
    }

    const eqFeatures = usgsRes.status === 'fulfilled' ? usgsRes.value?.features || [] : [];
    for (const q of eqFeatures.slice(0, 3)) {
      const p = q.properties || {};
      const qLat = q.geometry?.coordinates?.[1] ?? lat;
      const qLon = q.geometry?.coordinates?.[0] ?? lon;
      const dist = Math.round(haversineKm(lat, lon, qLat, qLon));
      alerts.push({
        id: `usgs-${q.id}`,
        eventEn: `M${Number(p.mag || 0).toFixed(1)} Earthquake`,
        eventDe: `Erdbeben M${Number(p.mag || 0).toFixed(1)}`,
        headlineEn: `M${Number(p.mag || 0).toFixed(1)} earthquake ${dist} km away (${p.place || 'region'})`,
        headlineDe: `Erdbeben M${Number(p.mag || 0).toFixed(1)} in ${dist} km (${p.place || 'Region'})`,
        descriptionEn: `Reported by USGS at ${p.place || 'nearby area'}. Distance: ${dist} km.`,
        descriptionDe: `Gemeldet von USGS: ${p.place || 'Umgebung'}. Entfernung: ${dist} km.`,
        instructionEn: 'Inspect structures for damage and expect possible aftershocks.',
        instructionDe: 'Gebäude auf Schäden prüfen und auf Nachbeben achten.',
        severity: (p.mag || 0) >= 5.5 ? 'severe' : 'moderate',
        urgency: 'expected',
        onset: p.time ? new Date(p.time).toISOString() : new Date().toISOString(),
        expires: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
        status: 'actual',
      });
    }

    res.json({
      source: 'Global (UN/EC GDACS + USGS)',
      region: 'GLOBAL',
      location: `${lat.toFixed(2)}, ${lon.toFixed(2)}`,
      fetchedAt: new Date().toISOString(),
      alerts,
    });
  } catch (err) {
    res.status(502).json({ error: 'Could not reach official alert feed', detail: String(err), alerts: [] });
  }
});

app.get('/api/live-hazards', async (req, res) => {
  const lat = Number(req.query.lat ?? 51.7189);
  const lon = Number(req.query.lon ?? 8.7575);

  try {
    const startTime = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&past_days=5&forecast_days=7&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,wind_speed_10m,wind_gusts_10m,weather_code&hourly=temperature_2m,precipitation_probability,wind_speed_10m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max&timezone=auto`;
    const floodUrl = `https://flood-api.open-meteo.com/v1/flood?latitude=${lat}&longitude=${lon}&daily=river_discharge,river_discharge_mean&forecast_days=7`;
    const usgsUrl = `https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&starttime=${encodeURIComponent(startTime)}&minmagnitude=2.5&latitude=${lat}&longitude=${lon}&maxradiuskm=600&orderby=time&limit=5`;

    const [weatherRes, floodRes, usgsRes] = await Promise.allSettled([
      fetch(weatherUrl, { signal: AbortSignal.timeout(5500) }).then((r) => (r.ok ? r.json() : null)),
      fetch(floodUrl, { signal: AbortSignal.timeout(5500) }).then((r) => (r.ok ? r.json() : null)),
      fetch(usgsUrl, { signal: AbortSignal.timeout(5500) }).then((r) => (r.ok ? r.json() : null)),
    ]);

    const weather = weatherRes.status === 'fulfilled' ? weatherRes.value : null;
    const flood = floodRes.status === 'fulfilled' ? floodRes.value : null;
    const usgs = usgsRes.status === 'fulfilled' ? usgsRes.value : null;

    if (!weather && !flood && !usgs) {
      return res.status(502).json({ error: 'All public sensor feeds are unreachable right now.' });
    }

    const cur = weather?.current;
    const dailyPrecip = weather?.daily?.precipitation_sum || [];
    const apiScoreMm = dailyPrecip.length ? computeAntecedentPrecipIndex(dailyPrecip.slice(0, 6), 0.85) : 0;
    const heatIndexC = cur ? computeHeatIndexC(cur.temperature_2m, cur.relative_humidity_2m) : 0;

    const dischargeArr = flood?.daily?.river_discharge || [];
    const dischargeMeanArr = flood?.daily?.river_discharge_mean || [];
    const riverDischarge = dischargeArr[0] ?? 0;
    const riverDischargeMean = dischargeMeanArr[0] ?? 0;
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

    const floodRisk = Math.min(35, Math.round(apiScoreMm * 0.8 + Math.max(0, (riverRatio - 1) * 20)));
    const heatRisk = heatIndexC >= 27 ? Math.min(25, Math.round((heatIndexC - 26) * 2.4)) : 0;
    const windRisk = cur ? Math.min(25, Math.round(Math.max(0, cur.wind_gusts_10m - 30) * 0.5)) : 0;
    const maxMag = earthquakes.reduce((m, q) => Math.max(m, q.mag), 0);
    const seismicRisk = maxMag >= 4.0 ? Math.min(15, Math.round((maxMag - 3.5) * 6)) : maxMag >= 2.5 ? 4 : 0;
    const index = Math.min(100, Math.max(0, floodRisk + heatRisk + windRisk + seismicRisk));

    const hourlyTimes = weather?.hourly?.time || [];
    const curHourIdx = Math.max(
      0,
      hourlyTimes.findIndex((t) => String(t).slice(0, 13) === String(cur?.time || '').slice(0, 13))
    );
    const hourly = hourlyTimes.slice(curHourIdx, curHourIdx + 12).map((t, i) => ({
      time: t,
      tempC: weather?.hourly?.temperature_2m?.[curHourIdx + i] ?? null,
      rainPct: weather?.hourly?.precipitation_probability?.[curHourIdx + i] ?? 0,
      windKmh: weather?.hourly?.wind_speed_10m?.[curHourIdx + i] ?? 0,
      code: weather?.hourly?.weather_code?.[curHourIdx + i] ?? 0,
    }));

    const dailyTimes = weather?.daily?.time || [];
    const todayStr = String(cur?.time || '').slice(0, 10);
    const todayIdx = Math.max(0, dailyTimes.findIndex((d) => d >= todayStr));
    const daily = dailyTimes.slice(todayIdx, todayIdx + 7).map((d, i) => ({
      date: d,
      maxC: weather?.daily?.temperature_2m_max?.[todayIdx + i] ?? null,
      minC: weather?.daily?.temperature_2m_min?.[todayIdx + i] ?? null,
      rainMm: weather?.daily?.precipitation_sum?.[todayIdx + i] ?? 0,
      rainPct: weather?.daily?.precipitation_probability_max?.[todayIdx + i] ?? 0,
      code: weather?.daily?.weather_code?.[todayIdx + i] ?? 0,
    }));

    res.json({
      fetchedAt: new Date().toISOString(),
      sources: {
        weather: weather ? 'Open-Meteo' : 'Unavailable',
        flood: flood ? 'Open-Meteo Flood (GloFAS)' : 'Unavailable',
        seismic: usgs ? 'USGS Earthquake Feed' : 'Unavailable',
      },
      weather: cur
        ? {
            temperatureC: cur.temperature_2m,
            apparentC: cur.apparent_temperature,
            humidityPct: cur.relative_humidity_2m,
            precipitationMm: cur.precipitation,
            windKmh: cur.wind_speed_10m,
            gustsKmh: cur.wind_gusts_10m,
            weatherCode: cur.weather_code ?? 0,
            heatIndexC,
            dailyRainMm: daily[0]?.rainMm ?? 0,
            dailyMaxTempC: daily[0]?.maxC ?? cur.temperature_2m,
          }
        : null,
      forecast: { hourly, daily },
      hydrology: {
        antecedentPrecipIndexMm: apiScoreMm,
        riverDischargeM3s: riverDischarge,
        riverDischargeMeanM3s: riverDischargeMean,
        riverRatio,
        dischargeForecast7d: dischargeArr.slice(0, 7),
      },
      physicsReference: {
        tsunamiDeepWaterSpeedKmh: Math.round(Math.sqrt(9.81 * 4000) * 3.6),
        formula: 'API_d = 0.85 * API_{d-1} + P_d | NOAA Rothfusz | c = sqrt(g * h)',
      },
      earthquakes,
      riskModel: {
        index,
        level: index >= 65 ? 'elevated' : index >= 35 ? 'moderate' : 'low',
        breakdown: { floodRisk, heatRisk, windRisk, seismicRisk },
        disclaimer: 'Statistical summary of public sensors. Not an official warning or disaster prediction.',
      },
    });
  } catch (err) {
    res.status(502).json({ error: 'Failed to read sensor feeds', detail: String(err) });
  }
});

function decodeXmlEntities(str) {
  return String(str || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

app.get('/api/news', async (req, res) => {
  const city = String(req.query.city || 'Los Angeles').trim();
  const q = encodeURIComponent(`${city} weather storm flood warning`);
  const rssUrl = `https://news.google.com/rss/search?q=${q}&hl=en-US&gl=US&ceid=US:en`;
  try {
    const resp = await fetch(rssUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; ClearAlert/2.0)',
        Accept: 'application/rss+xml, application/xml, text/xml',
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!resp.ok) return res.status(502).json({ error: 'News feed unavailable', articles: [] });
    const xml = await resp.text();
    const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 8).map((m, idx) => {
      const block = m[1];
      const titleRaw = decodeXmlEntities((block.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '');
      const source = decodeXmlEntities((block.match(/<source[^>]*>([\s\S]*?)<\/source>/) || [])[1] || 'News');
      const link = decodeXmlEntities((block.match(/<link>([\s\S]*?)<\/link>/) || [])[1] || '');
      const pubDate = (block.match(/<pubDate>([\s\S]*?)<\/pubDate>/) || [])[1] || '';
      const cleanTitle = titleRaw.replace(new RegExp(`\\s*-\\s*${source.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`), '').trim();
      return {
        id: `news-${idx}-${cleanTitle.slice(0, 12)}`,
        title: cleanTitle || titleRaw,
        source,
        url: link,
        publishedAt: pubDate ? new Date(pubDate).toISOString() : new Date().toISOString(),
      };
    });
    res.json({ source: 'Google News RSS', query: city, fetchedAt: new Date().toISOString(), articles: items });
  } catch (err) {
    res.status(502).json({ error: 'Could not reach news feed', detail: String(err), articles: [] });
  }
});

// Nearby shelters: Google Maps Places API (New) when GOOGLE_MAPS_API_KEY is configured,
// otherwise OpenStreetMap Overpass API, falling back to verified Paderborn locations.
app.get('/api/shelters', async (req, res) => {
  const lat = Number(req.query.lat ?? 51.7189);
  const lon = Number(req.query.lon ?? 8.7575);

  if (hasMapsKey) {
    try {
      const resp = await fetch('https://places.googleapis.com/v1/places:searchNearby', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': MAPS_KEY,
          'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.location,places.types',
        },
        body: JSON.stringify({
          includedTypes: ['hospital', 'fire_station', 'community_center'],
          maxResultCount: 6,
          locationRestriction: {
            circle: { center: { latitude: lat, longitude: lon }, radius: 4500 },
          },
        }),
        signal: AbortSignal.timeout(5500),
      });
      if (resp.ok) {
        const data = await resp.json();
        const shelters = (data.places || []).map((p) => {
          const pLat = p.location?.latitude ?? lat;
          const pLon = p.location?.longitude ?? lon;
          const dist = haversineKm(lat, lon, pLat, pLon);
          const types = p.types || [];
          const type = types.includes('hospital')
            ? 'hospital'
            : types.includes('fire_station')
            ? 'fire_station'
            : 'shelter';
          return {
            id: p.id,
            name: p.displayName?.text || 'Emergency facility',
            type,
            lat: pLat,
            lon: pLon,
            address: p.formattedAddress || `${dist.toFixed(1)} km away`,
            note: 'Google Places verified facility',
            distanceKm: Number(dist.toFixed(2)),
            etaMinWalk: Math.max(2, Math.round(dist * 12)),
          };
        }).sort((a, b) => a.distanceKm - b.distanceKm);
        if (shelters.length > 0) {
          return res.json({ source: 'Google Maps Places API', shelters });
        }
      }
    } catch {
      // fall through to Overpass / verified directory
    }
  }

  try {
    const query = `[out:json][timeout:5];(
      node["amenity"="hospital"](around:4500,${lat},${lon});
      node["amenity"="fire_station"](around:4500,${lat},${lon});
      node["amenity"="shelter"](around:4500,${lat},${lon});
    );out body 10;`;
    const resp = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `data=${encodeURIComponent(query)}`,
      signal: AbortSignal.timeout(5000),
    });
    if (resp.ok) {
      const data = await resp.json();
      const mapped = (data.elements || [])
        .filter((el) => el.tags?.name)
        .map((el) => {
          const dist = haversineKm(lat, lon, el.lat, el.lon);
          const type =
            el.tags.amenity === 'hospital'
              ? 'hospital'
              : el.tags.amenity === 'fire_station'
              ? 'fire_station'
              : 'shelter';
          return {
            id: `osm-${el.id}`,
            name: el.tags.name,
            type,
            lat: el.lat,
            lon: el.lon,
            address:
              [el.tags['addr:street'], el.tags['addr:housenumber']].filter(Boolean).join(' ') ||
              `${dist.toFixed(1)} km away`,
            note: 'OpenStreetMap verified facility',
            distanceKm: Number(dist.toFixed(2)),
            etaMinWalk: Math.max(2, Math.round(dist * 12)),
          };
        })
        .sort((a, b) => a.distanceKm - b.distanceKm)
        .slice(0, 6);
      if (mapped.length >= 2) {
        return res.json({ source: 'OpenStreetMap', shelters: mapped });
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

  res.json({ source: 'Verified Paderborn directory', shelters });
});

// In-app route calculation (Google Routes API when key set, otherwise direct segment estimate)
app.post('/api/route', async (req, res) => {
  const { originLat, originLon, destLat, destLon, mode = 'WALK' } = req.body || {};
  if (originLat == null || originLon == null || destLat == null || destLon == null) {
    return res.status(400).json({ error: 'Missing origin or destination coordinates.' });
  }

  if (hasMapsKey) {
    try {
      const resp = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': MAPS_KEY,
          'X-Goog-FieldMask':
            'routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline,routes.legs.steps.distanceMeters,routes.legs.steps.navigationInstruction',
        },
        body: JSON.stringify({
          origin: { location: { latLng: { latitude: originLat, longitude: originLon } } },
          destination: { location: { latLng: { latitude: destLat, longitude: destLon } } },
          travelMode: mode === 'DRIVE' ? 'DRIVE' : 'WALK',
        }),
        signal: AbortSignal.timeout(5500),
      });
      if (resp.ok) {
        const data = await resp.json();
        const r = data.routes?.[0];
        if (r) {
          const steps = (r.legs?.[0]?.steps || []).slice(0, 6).map((st) => ({
            distanceMeters: st.distanceMeters || 0,
            maneuver: st.navigationInstruction?.maneuver || 'STRAIGHT',
            instructions: st.navigationInstruction?.instructions || '',
          }));
          return res.json({
            source: 'Google Routes API',
            distanceKm: Number(((r.distanceMeters || 0) / 1000).toFixed(2)),
            durationMin: Math.max(1, Math.round(parseInt(String(r.duration || '60s'), 10) / 60)),
            encodedPolyline: r.polyline?.encodedPolyline || null,
            steps,
          });
        }
      }
    } catch {
      // fall through to direct estimate
    }
  }

  const dist = haversineKm(originLat, originLon, destLat, destLon);
  res.json({
    source: 'Direct distance estimate (set GOOGLE_MAPS_API_KEY for street routing)',
    distanceKm: Number(dist.toFixed(2)),
    durationMin: Math.max(1, Math.round(dist * (mode === 'DRIVE' ? 2.5 : 12))),
    encodedPolyline: null,
  });
});

app.get('/api/global-events', async (_req, res) => {
  try {
    const [eonetRes, gdacsRes] = await Promise.allSettled([
      fetch('https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=6', {
        signal: AbortSignal.timeout(5500),
      }).then((r) => (r.ok ? r.json() : null)),
      fetch('https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH?eventlist=EQ;FL;TC;WF;VO&limit=6', {
        signal: AbortSignal.timeout(5500),
      }).then((r) => (r.ok ? r.json() : null)),
    ]);

    const events = [];
    const gdacs = gdacsRes.status === 'fulfilled' ? gdacsRes.value?.features || [] : [];
    for (const f of gdacs.slice(0, 6)) {
      const p = f.properties || {};
      events.push({
        id: `gdacs-${p.eventid || Math.random()}`,
        title: `${p.name || 'Global event'} (${p.alertlevel || 'Info'})`,
        category: p.eventtype || 'GDACS',
        date: p.fromdate || null,
        link: p.url?.report || 'https://www.gdacs.org/',
        source: 'UN/EC GDACS',
      });
    }
    const eonet = eonetRes.status === 'fulfilled' ? eonetRes.value?.events || [] : [];
    for (const e of eonet.slice(0, 6)) {
      events.push({
        id: e.id,
        title: e.title,
        category: e.categories?.[0]?.title || 'Event',
        date: e.geometry?.[0]?.date || null,
        link: e.link || 'https://eonet.gsfc.nasa.gov/',
        source: 'NASA EONET v3',
      });
    }
    res.json({ source: 'UN/EC GDACS + NASA EONET v3', events });
  } catch (err) {
    res.status(502).json({ error: 'Could not reach global event feeds', detail: String(err), events: [] });
  }
});

app.post('/api/translate-alert', async (req, res) => {
  const body = req.body || {};
  const alertText =
    body.alertText ||
    body.alert?.officialText ||
    body.alert?.description ||
    body.alert?.text ||
    body.alert?.body ||
    body.alert?.headline;
  const title = body.title || body.alert?.title || 'Official warning';
  const source = body.source || body.alert?.source || 'Official source';
  const isTest = body.isTest ?? body.alert?.isTest ?? false;
  const household = body.household || body.profile || {};
  const language = body.language || 'en';
  if (!alertText) return res.status(400).json({ error: 'Missing alertText.' });
  const langLabel = language === 'hi' ? 'Hindi (Devanagari script)' : language === 'de' ? 'German' : 'English';

  if (!ai) {
    return res.json({
      configured: false,
      message: 'GEMINI_API_KEY is not set on the server. Showing built-in guidance for this alert.',
    });
  }

  try {
    const startedAt = Date.now();
    const issuedAt = body.issuedAt || body.alert?.issuedAt || '';
    const issuedLabel = issuedAt
      ? new Date(issuedAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })
      : '';
    const sourceAttribution = issuedLabel
      ? `Based on ${source} issued at ${issuedLabel}`
      : `Based on ${source}`;

    const prompt = `You are writing calm, grounded emergency directions for ClearAlert.
Rules:
- Never predict disasters or invent warnings.
- Use ONLY the official alert text below. Every step must trace directly to the alert text and household profile.
- Write in plain short sentences in ${langLabel}. Do not use em dashes.
- Group recommendations into priority values: "now" (Do Now), "soon" (Do Soon), and "prepare" (Prepare).
- Give member-specific guidance when relevant (elderly, limited mobility, wheelchair, medical conditions, children, pets, living alone).
- For each step, include "why" (one plain sentence explaining why this step fits the official alert and household) and "quote" (a short verbatim phrase from the official text).

Official source: ${source}
Test simulation: ${isTest ? 'YES' : 'NO'}
Title: ${title}
Official text: ${alertText}
Household profile: ${JSON.stringify(household)}

Return JSON only:
{
  "headline": "short calm sentence",
  "summary": "1 or 2 calm sentences",
  "spokenScript": "short spoken announcement",
  "steps": [
    {
      "id": "s1",
      "title": "3 to 6 words",
      "detail": "one plain instruction",
      "priority": "now",
      "forWho": "who this applies to",
      "why": "one sentence linking this step to the official text and household",
      "quote": "short phrase from official text",
      "suppliesToGrab": ["item 1", "item 2"]
    }
  ]
}`;

    const response = await ai.interactions.create({
      model: TEXT_MODEL,
      input: prompt,
      generation_config: FAST_GEN_CONFIG,
      response_format: { type: 'text', mime_type: 'application/json' },
    });
    const latencyMs = Date.now() - startedAt;
    const parsed = safeJsonParse(response.output_text);
    if (!parsed?.steps) return res.status(502).json({ error: 'Server received an invalid response format.' });
    res.json({
      configured: true,
      mode: 'live-gemini',
      model: TEXT_MODEL,
      latencyMs,
      grounded: true,
      sourceAttribution,
      result: {
        headline: parsed.headline,
        plainSummary: parsed.plainSummary || parsed.summary || '',
        summary: parsed.summary || parsed.plainSummary || '',
        spokenScript: parsed.spokenScript || parsed.headline || '',
        steps: parsed.steps.map((st, idx) => ({
          id: st.id || `g-${idx + 1}`,
          title: st.title || 'Follow official guidance',
          detail: st.detail || '',
          priority: ['now', 'soon', 'prepare'].includes(st.priority) ? st.priority : 'now',
          forWho: st.forWho || 'Household',
          why: st.why || `Grounded in ${source}.`,
          quote: st.quote || '',
          suppliesToGrab: Array.isArray(st.suppliesToGrab) ? st.suppliesToGrab : [],
        })),
      },
    });
  } catch (err) {
    res.status(502).json({ error: 'Could not translate alert right now.', detail: String(err) });
  }
});

// Grounded Q&A strictly from official alert text + approved household notes.
// Accepts either typed `question` or base64 audio (`audioBase64`, `audioMimeType`) for voice questions.
app.post('/api/ask-alert', async (req, res) => {
  const { question, audioBase64, audioMimeType, officialText, title, household, language, source } = req.body || {};
  if (!officialText) return res.status(400).json({ error: 'Missing officialText.' });
  if (!question && !audioBase64) return res.status(400).json({ error: 'Provide a question or audio clip.' });

  const langLabel = language === 'hi' ? 'Hindi (Devanagari script)' : language === 'de' ? 'German' : 'English';
  const fallbackUnknown =
    language === 'hi'
      ? 'सरकारी चेतावनी में इसकी जानकारी नहीं है। स्थानीय आपातकालीन निर्देशों का पालन करें।'
      : language === 'de'
      ? 'Dazu steht nichts in der amtlichen Warnung. Bitte folgen Sie den lokalen Notfallhinweisen.'
      : "I cannot answer that from the official alert. Follow local emergency instructions.";

  if (!ai) {
    return res.json({
      configured: false,
      transcript: question || '',
      answer: fallbackUnknown,
      grounded: false,
      refused: true,
      latencyMs: 0,
      note: 'Set GEMINI_API_KEY in server/.env to enable live grounded voice answers.',
    });
  }

  try {
    const startedAt = Date.now();
    let userQuestion = String(question || '').trim();
    if (!userQuestion && audioBase64) {
      const cleanAudio = String(audioBase64).replace(/^data:[^;]+;base64,/, '');
      const txResp = await ai.interactions.create({
        model: TEXT_MODEL,
        generation_config: FAST_GEN_CONFIG,
        input: [
          { type: 'audio', mime_type: audioMimeType || 'audio/mp4', data: cleanAudio },
          { type: 'text', text: 'Transcribe this short spoken question verbatim. Return plain text only.' },
        ],
      });
      userQuestion = (txResp.output_text || '').trim();
    }

    const prompt = `You are a strictly grounded emergency assistant. Answer the user's question about an active warning.

Decision rule:
- Set "grounded": true if the official alert text OR household profile directly answers or clearly implies the answer (including simple yes/no safety questions like "should we go in the basement?" when the text says "avoid basements"). Quote the exact supporting phrase in "quote".
- Set "grounded": false ONLY if the official alert text does NOT contain the needed fact (for example exact water depth on a named street, future dates or predictions beyond the bulletin, structural engineering guarantees, or unrelated trivia). In that case, reply with exactly: "${fallbackUnknown}" and set "quote": "".

Writing rules:
- Plain short sentences in ${langLabel}. Do not use em dashes. Never predict disasters.

Official source: ${source || 'Official warning'}
Official alert title: ${title || 'Official warning'}
Official alert text: ${officialText}
Household: ${JSON.stringify(household || [])}
Question: ${userQuestion}

Return JSON only:
{ "answer": "...", "grounded": true, "quote": "short exact phrase from the official text or empty string", "reason": "brief explanation of why grounded or refused" }`;

    const response = await ai.interactions.create({
      model: TEXT_MODEL,
      input: prompt,
      generation_config: FAST_GEN_CONFIG,
      response_format: { type: 'text', mime_type: 'application/json' },
    });
    const latencyMs = Date.now() - startedAt;
    const parsed = safeJsonParse(response.output_text);
    if (!parsed) return res.status(502).json({ error: 'Could not read grounded answer.' });
    const grounded = Boolean(parsed.grounded);
    res.json({
      configured: true,
      model: TEXT_MODEL,
      latencyMs,
      transcript: userQuestion,
      answer: parsed.answer || fallbackUnknown,
      grounded,
      refused: !grounded,
      quote: grounded ? parsed.quote || '' : '',
      reason: parsed.reason || '',
    });
  } catch (err) {
    res.status(502).json({ error: 'Voice question failed.', detail: String(err) });
  }
});

// Multimodal hazard scene photo analysis strictly bounded by the current official alert
app.post('/api/analyze-hazard-photo', async (req, res) => {
  const { imageBase64, mimeType, officialText, title, source, language } = req.body || {};
  if (!imageBase64) return res.status(400).json({ error: 'Please upload a photo first.' });

  if (!ai) {
    return res.status(503).json({
      configured: false,
      error: 'Scene analysis requires GEMINI_API_KEY on the server.',
    });
  }

  const langLabel = language === 'hi' ? 'Hindi (Devanagari script)' : language === 'de' ? 'German' : 'English';
  const defaultDisclaimer =
    language === 'hi'
      ? 'यह केवल फ़ोटो पर आधारित प्रारंभिक सहायता है। यह सरकारी आपातकालीन मूल्यांकन या इंजीनियरिंग जाँच का विकल्प नहीं है।'
      : language === 'de'
      ? 'Dies ist nur eine vorläufige Foto-Einschätzung und ersetzt keine amtliche Einsatzleitung oder statische Prüfung.'
      : 'Preliminary visual guidance only. This does not replace official emergency responders or structural inspection.';

  try {
    const startedAt = Date.now();
    const cleanB64 = String(imageBase64).replace(/^data:[^;]+;base64,/, '');
    const response = await ai.interactions.create({
      model: TEXT_MODEL,
      generation_config: FAST_GEN_CONFIG,
      input: [
        { type: 'image', mime_type: mimeType || 'image/jpeg', data: cleanB64 },
        {
          type: 'text',
          text: `You are analyzing a user-submitted photo during an active alert.
Official source: ${source || 'Official warning'}
Alert title: ${title || 'Active alert'}
Official alert text: ${officialText || 'None provided'}

Strict safety rules:
- Describe only clearly visible objects and conditions in the photo.
- Never claim a structure, road, or water depth is guaranteed safe.
- Align recommendations strictly with the official alert context.
- Write in plain short sentences in ${langLabel}. Do not use em dashes.

Return JSON only:
{
  "summary": "1 or 2 calm sentences describing what is visible in context of the alert",
  "riskLevel": "low" | "moderate" | "elevated" | "unclear",
  "observed": ["short observation 1", "short observation 2"],
  "recommendedActions": ["safe next step 1", "safe next step 2"],
  "safetyDisclaimer": "${defaultDisclaimer}"
}`,
        },
      ],
      response_format: { type: 'text', mime_type: 'application/json' },
    });
    const latencyMs = Date.now() - startedAt;
    const parsed = safeJsonParse(response.output_text);
    if (!parsed) return res.status(502).json({ error: 'Could not read hazard photo analysis.' });
    res.json({
      configured: true,
      mode: 'live-gemini',
      model: TEXT_MODEL,
      latencyMs,
      grounded: true,
      result: {
        summary: parsed.summary || '',
        riskLevel: ['low', 'moderate', 'elevated', 'unclear'].includes(parsed.riskLevel)
          ? parsed.riskLevel
          : 'unclear',
        observed: Array.isArray(parsed.observed) ? parsed.observed.slice(0, 5) : [],
        recommendedActions: Array.isArray(parsed.recommendedActions) ? parsed.recommendedActions.slice(0, 4) : [],
        safetyDisclaimer: parsed.safetyDisclaimer || defaultDisclaimer,
      },
    });
  } catch (err) {
    res.status(502).json({ error: 'Hazard photo analysis failed.', detail: String(err) });
  }
});

// Local Raspberry Pi audio alert relay contract (honest preview — does not claim live connected hardware)
app.get('/api/pi-relay-status', (req, res) => {
  const city = String(req.query.city || 'Paderborn');
  const lang = String(req.query.lang || 'en');
  const severity = String(req.query.severity || 'warning');
  res.json({
    status: 'ready-to-pair',
    hardwareConnected: false,
    endpointExample: 'http://clearalert-pi.local:8765/play',
    transport: 'LAN HTTP POST (local offline-capable)',
    note: 'Preview payload formatted for a Raspberry Pi speaker relay running on your local Wi-Fi.',
    samplePayload: {
      schema: 'clearalert.pi-relay.v1',
      city,
      language: lang,
      severity,
      audioFormat: 'audio/wav',
      ttsModel: TTS_MODEL,
      fallbackChime: true,
      repeatEverySeconds: severity === 'warning' ? 120 : 0,
    },
  });
});

// Honest supply photo check (no fake results when key is missing)
app.post('/api/audit-stock-photo', async (req, res) => {
  const { imageBase64, mimeType, householdCount, language } = req.body || {};
  if (!imageBase64) return res.status(400).json({ error: 'Please select or capture a photo first.' });

  if (!ai) {
    return res.status(503).json({
      configured: false,
      error: 'Photo check needs GEMINI_API_KEY in server/.env. No items were guessed.',
    });
  }

  const langLabel = language === 'hi' ? 'Hindi (Devanagari)' : language === 'de' ? 'German' : 'English';
  try {
    const cleanB64 = String(imageBase64).replace(/^data:[^;]+;base64,/, '');
    const response = await ai.interactions.create({
      model: TEXT_MODEL,
      generation_config: FAST_GEN_CONFIG,
      input: [
        { type: 'image', mime_type: mimeType || 'image/jpeg', data: cleanB64 },
        {
          type: 'text',
          text: `Look at this photo of emergency supplies for ${householdCount || 3} people. List only items you can clearly see, then list what seems missing for 72 hours (water 9L/person, non-perishable food, first aid, flashlight/batteries, power bank, documents). Write in plain ${langLabel}. No em dashes. Return JSON only: { "summary": "...", "detected": [{ "name": "...", "estimatedQty": 2, "unit": "L|cans|kit|pcs", "category": "water|food|medical|power|documents|pets" }], "missing": ["...", "..."] }`,
        },
      ],
      response_format: { type: 'text', mime_type: 'application/json' },
    });
    const parsed = safeJsonParse(response.output_text);
    if (!parsed) return res.status(502).json({ error: 'Could not read photo check result.' });
    res.json({ configured: true, mode: 'live-gemini', model: TEXT_MODEL, result: parsed });
  } catch (err) {
    res.status(502).json({ error: 'Photo check failed.', detail: String(err) });
  }
});

const TTS_CACHE = new Map();
const TTS_MODELS = ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts'];
const TTS_VOICE = 'Kore';
const TTS_STYLE_BY_LANG = {
  en: 'calm, steady, clear emergency guidance with crisp articulation and measured pacing',
  hi: 'शांत, स्पष्ट और स्थिर आपातकालीन मार्गदर्शन, साफ उच्चारण और धीमी गति के साथ',
  de: 'ruhige, klare und deutliche Notfallanleitung mit ruhigem Tempo und sauberer Aussprache',
};

app.post('/api/tts', async (req, res) => {
  const { text, language } = req.body || {};
  if (!text) return res.status(400).json({ error: 'Missing text.' });
  if (!aiBeta) {
    return res.json({ mode: 'device-speech', message: 'Using device voice.' });
  }

  const lang = language === 'hi' || language === 'de' ? language : 'en';
  const cleanText = String(text).trim();
  const key = `${lang}:${TTS_VOICE}:${cleanText}`;
  const hit = TTS_CACHE.get(key);
  if (hit) {
    return res.json({
      mode: 'live-tts',
      cached: true,
      model: hit.model,
      voice: hit.voice,
      mimeType: hit.mimeType,
      audioBase64: hit.audioBase64,
      language: lang,
    });
  }

  const style = TTS_STYLE_BY_LANG[lang];
  let lastReason = 'No audio returned by model.';

  for (const model of TTS_MODELS) {
    try {
      const startedAt = Date.now();
      const response = await aiBeta.interactions.create({
        model,
        input: [
          {
            type: 'user_input',
            content: [
              {
                type: 'text',
                text: cleanText,
                annotations: [{ type: 'speech_metadata', style }],
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [{ voice: TTS_VOICE }],
        },
      });
      if (response.output_audio?.data) {
        const mimeType = response.output_audio.mime_type || 'audio/wav';
        const latencyMs = Date.now() - startedAt;
        if (TTS_CACHE.size > 40) {
          const oldest = TTS_CACHE.keys().next().value;
          if (oldest) TTS_CACHE.delete(oldest);
        }
        TTS_CACHE.set(key, {
          mimeType,
          audioBase64: response.output_audio.data,
          model,
          voice: TTS_VOICE,
        });
        return res.json({
          mode: 'live-tts',
          cached: false,
          model,
          voice: TTS_VOICE,
          latencyMs,
          mimeType,
          audioBase64: response.output_audio.data,
          language: lang,
        });
      }
      lastReason = `${model}: no audio payload returned`;
    } catch (err) {
      lastReason = err instanceof Error ? err.message : String(err);
      console.error(`TTS error (${model}):`, lastReason);
    }
  }

  res.json({ mode: 'device-speech', reason: lastReason });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`ClearAlert server on http://localhost:${PORT} (Gemini: ${hasGeminiKey}, Google Maps: ${hasMapsKey})`);
});
