import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { CachedAlertSnapshot, LiveDwdAlert, LiveHazardData, Shelter } from './types';
import { PADERBORN, RegionPreset } from '../data/presets';

const CACHE_ALERTS = '@clearalert_cache_alerts_v2';
const CACHE_HAZARDS = '@clearalert_cache_hazards_v2';
const CACHE_SHELTERS = '@clearalert_cache_shelters_v3';
const MAX_CACHE_SHELTER_KM = 25;

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (v: number) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Automatically points web preview to localhost:3001; native can be overridden via EXPO_PUBLIC_API_BASE
export function getApiBase(): string {
  if (process.env.EXPO_PUBLIC_API_BASE) {
    return process.env.EXPO_PUBLIC_API_BASE.replace(/\/$/, '');
  }
  if (Platform.OS === 'web') {
    return 'http://localhost:3001';
  }
  return 'https://clearalert.umangraval.me';
}

async function fetchWithTimeout(url: string, options: RequestInit = {}, timeoutMs = 5000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function loadCachedAlerts(): Promise<CachedAlertSnapshot | null> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_ALERTS);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function loadCachedHazards(): Promise<LiveHazardData | null> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_HAZARDS);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.riskModel?.level && parsed?.hydrology ? parsed : null;
  } catch {
    return null;
  }
}

export async function loadCachedShelters(
  targetLat?: number,
  targetLon?: number
): Promise<{ source: string; shelters: Shelter[]; fetchedAt?: string; stale?: boolean } | null> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_SHELTERS);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.shelters) || parsed.shelters.length === 0) return null;
    // Validate geographic proximity so cached shelters from one city NEVER show in another city
    if (typeof targetLat === 'number' && typeof targetLon === 'number') {
      const cLat = Number(parsed.center?.lat);
      const cLon = Number(parsed.center?.lon);
      if (!Number.isFinite(cLat) || !Number.isFinite(cLon)) return null;
      if (haversineKm(targetLat, targetLon, cLat, cLon) > MAX_CACHE_SHELTER_KM) return null;
      const nearby = parsed.shelters.filter((s: Shelter) =>
        Number.isFinite(Number(s.lat)) &&
        Number.isFinite(Number(s.lon)) &&
        haversineKm(targetLat, targetLon, Number(s.lat), Number(s.lon)) <= MAX_CACHE_SHELTER_KM
      );
      if (nearby.length === 0) return null;
      return {
        source: `${parsed.source || 'Cached directory'} (cached)`,
        shelters: nearby,
        fetchedAt: parsed.fetchedAt,
        stale: true,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function fetchLiveDwdAlerts(region?: RegionPreset): Promise<{
  snapshot: CachedAlertSnapshot;
  offline: boolean;
}> {
  const lat = region?.lat ?? PADERBORN.lat;
  const lon = region?.lon ?? PADERBORN.lon;
  const regionName = region?.shortName ?? PADERBORN.shortName;

  // 1. Primary: Unified global server endpoint (US NWS, DE DWD, Global GDACS + USGS)
  try {
    const resp = await fetchWithTimeout(
      `${getApiBase()}/api/official-alerts?lat=${lat}&lon=${lon}`,
      {},
      6500
    );
    if (resp.ok) {
      const data = await resp.json();
      const snapshot: CachedAlertSnapshot = {
        source: data.source || region?.sourceLabel || 'Official alert feed',
        location: data.location || regionName,
        fetchedAt: data.fetchedAt || new Date().toISOString(),
        alerts: Array.isArray(data.alerts) ? data.alerts : [],
      };
      await AsyncStorage.setItem(CACHE_ALERTS, JSON.stringify(snapshot)).catch(() => {});
      return { snapshot, offline: false };
    }
  } catch {
    // try direct public fallback below
  }

  // 2. Direct fallback (zero backend needed): DWD for DE, NWS for US
  try {
    if (region?.countryCode === 'US') {
      const resp = await fetchWithTimeout(
        `https://api.weather.gov/alerts/active?point=${lat.toFixed(4)},${lon.toFixed(4)}`,
        { headers: { 'User-Agent': 'ClearAlertGlobal/2.0', Accept: 'application/geo+json' } },
        5500
      );
      if (!resp.ok) throw new Error('NWS feed unavailable');
      const data = await resp.json();
      const alerts: LiveDwdAlert[] = (data.features || []).slice(0, 8).map((f: any) => {
        const p = f.properties || {};
        return {
          id: String(f.id || p.id),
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
      const snapshot: CachedAlertSnapshot = {
        source: 'US National Weather Service',
        location: regionName,
        fetchedAt: new Date().toISOString(),
        alerts,
      };
      await AsyncStorage.setItem(CACHE_ALERTS, JSON.stringify(snapshot)).catch(() => {});
      return { snapshot, offline: false };
    }

    const resp = await fetchWithTimeout(
      `https://api.brightsky.dev/alerts?lat=${lat}&lon=${lon}`,
      {},
      5500
    );
    if (!resp.ok) throw new Error('Official feed unavailable');
    const data = await resp.json();
    const alerts: LiveDwdAlert[] = (data.alerts || []).map((a: any) => ({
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
    const snapshot: CachedAlertSnapshot = {
      source: 'DWD (BrightSky API)',
      location: data.location?.name || regionName,
      fetchedAt: new Date().toISOString(),
      alerts,
    };
    await AsyncStorage.setItem(CACHE_ALERTS, JSON.stringify(snapshot)).catch(() => {});
    return { snapshot, offline: false };
  } catch {
    const cached = await loadCachedAlerts();
    if (cached) return { snapshot: cached, offline: true };
    return {
      snapshot: {
        source: 'Offline',
        location: regionName,
        fetchedAt: '',
        alerts: [],
      },
      offline: true,
    };
  }
}

export async function fetchLiveHazards(region?: RegionPreset): Promise<{ data: LiveHazardData | null; offline: boolean }> {
  const lat = region?.lat ?? PADERBORN.lat;
  const lon = region?.lon ?? PADERBORN.lon;
  try {
    const resp = await fetchWithTimeout(
      `${getApiBase()}/api/live-hazards?lat=${lat}&lon=${lon}`,
      {},
      5500
    );
    if (resp.ok) {
      const data: LiveHazardData = await resp.json();
      if (data?.riskModel?.level && data?.hydrology && data?.physicsReference) {
        await AsyncStorage.setItem(CACHE_HAZARDS, JSON.stringify(data)).catch(() => {});
        return { data, offline: false };
      }
    }
  } catch {
    // try direct public API fallback below
  }

  try {
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&past_days=5&forecast_days=3&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,wind_speed_10m,wind_gusts_10m&daily=precipitation_sum&timezone=auto`;
    const floodUrl = `https://flood-api.open-meteo.com/v1/flood?latitude=${lat}&longitude=${lon}&daily=river_discharge,river_discharge_mean&forecast_days=7`;
    const [wRes, fRes] = await Promise.allSettled([
      fetchWithTimeout(weatherUrl, {}, 5000).then((r) => (r.ok ? r.json() : null)),
      fetchWithTimeout(floodUrl, {}, 5000).then((r) => (r.ok ? r.json() : null)),
    ]);
    const weather = wRes.status === 'fulfilled' ? wRes.value : null;
    const flood = fRes.status === 'fulfilled' ? fRes.value : null;
    if (!weather && !flood) throw new Error('Offline');

    const cur = weather?.current;
    const dailyPrecip: number[] = weather?.daily?.precipitation_sum || [];
    let apiMm = 0;
    for (const p of dailyPrecip.slice(0, 6)) apiMm = apiMm * 0.85 + (Number(p) || 0);
    apiMm = Number(apiMm.toFixed(1));

    const disArr: number[] = flood?.daily?.river_discharge || [0];
    const meanArr: number[] = flood?.daily?.river_discharge_mean || [0];
    const discharge = disArr[0] ?? 0;
    const mean = meanArr[0] ?? 0;
    const riverRatio = mean > 0 ? Number((discharge / mean).toFixed(2)) : 1;

    const windRisk = cur ? Math.min(25, Math.round(Math.max(0, cur.wind_gusts_10m - 30) * 0.5)) : 0;
    const floodRisk = Math.min(35, Math.round(apiMm * 0.8 + Math.max(0, (riverRatio - 1) * 20)));
    const index = Math.min(100, floodRisk + windRisk);

    const data: LiveHazardData = {
      fetchedAt: new Date().toISOString(),
      sources: {
        weather: weather ? 'Open-Meteo' : 'Unavailable',
        flood: flood ? 'Open-Meteo Flood (GloFAS)' : 'Unavailable',
        seismic: 'USGS (via server)',
      },
      weather: cur
        ? {
            temperatureC: cur.temperature_2m,
            apparentC: cur.apparent_temperature,
            humidityPct: cur.relative_humidity_2m,
            precipitationMm: cur.precipitation,
            windKmh: cur.wind_speed_10m,
            gustsKmh: cur.wind_gusts_10m,
            heatIndexC: cur.temperature_2m,
          }
        : null,
      hydrology: {
        antecedentPrecipIndexMm: apiMm,
        riverDischargeM3s: discharge,
        riverDischargeMeanM3s: mean,
        riverRatio,
        dischargeForecast7d: disArr.slice(0, 7),
      },
      physicsReference: {
        tsunamiDeepWaterSpeedKmh: Math.round(Math.sqrt(9.81 * 4000) * 3.6),
        formula: 'API_d = 0.85 * API_{d-1} + P_d | NOAA Rothfusz | c = sqrt(g * h)',
      },
      earthquakes: [],
      riskModel: {
        index,
        level: index >= 65 ? 'elevated' : index >= 35 ? 'moderate' : 'low',
        breakdown: { floodRisk, heatRisk: 0, windRisk, seismicRisk: 0 },
        disclaimer: 'Statistical summary of public sensors. Not an official warning or disaster prediction.',
      },
    };
    await AsyncStorage.setItem(CACHE_HAZARDS, JSON.stringify(data)).catch(() => {});
    return { data, offline: false };
  } catch {
    const cached = await loadCachedHazards();
    return { data: cached, offline: true };
  }
}

export async function fetchShelters(
  region?: RegionPreset
): Promise<{ source: string; shelters: Shelter[]; available: boolean; fetchedAt?: string; stale?: boolean }> {
  const lat = region?.lat ?? PADERBORN.lat;
  const lon = region?.lon ?? PADERBORN.lon;
  try {
    const resp = await fetchWithTimeout(
      `${getApiBase()}/api/shelters?lat=${lat}&lon=${lon}`,
      {},
      6000
    );
    if (resp.ok) {
      const data = await resp.json();
      const valid = Array.isArray(data.shelters)
        ? data.shelters.filter(
            (s: Shelter) =>
              Number.isFinite(Number(s.lat)) &&
              Number.isFinite(Number(s.lon)) &&
              haversineKm(lat, lon, Number(s.lat), Number(s.lon)) <= MAX_CACHE_SHELTER_KM
          )
        : [];
      if (valid.length > 0) {
        const result = {
          source: data.source || 'Verified directory',
          shelters: valid,
          available: true,
          fetchedAt: data.fetchedAt || new Date().toISOString(),
          stale: Boolean(data.stale),
          center: { lat, lon },
        };
        await AsyncStorage.setItem(CACHE_SHELTERS, JSON.stringify(result)).catch(() => {});
        return result;
      }
      // Server honestly reported no verified shelters for this area: do NOT return wrong-city fallback
      return {
        source: data.source || 'Unavailable for this location',
        shelters: [],
        available: false,
        fetchedAt: data.fetchedAt || new Date().toISOString(),
      };
    }
  } catch {
    // fallback strictly to geographically validated local cache
  }
  const cached = await loadCachedShelters(lat, lon);
  if (cached) return { ...cached, available: true };
  return {
    source: 'Unavailable (offline, no verified local facilities cached)',
    shelters: [],
    available: false,
  };
}

export async function askAboutAlert(payload: {
  question?: string;
  audioBase64?: string;
  audioMimeType?: string;
  officialText: string;
  title: string;
  household: any[];
  language: string;
}): Promise<{
  ok: boolean;
  configured?: boolean;
  transcript?: string;
  answer: string;
  grounded?: boolean;
  quote?: string;
  note?: string;
}> {
  try {
    const resp = await fetchWithTimeout(
      `${getApiBase()}/api/ask-alert`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      12000
    );
    const data = await resp.json();
    if (!resp.ok) {
      return { ok: false, answer: data.error || 'Could not reach the answer server.' };
    }
    return { ok: true, ...data };
  } catch {
    return {
      ok: false,
      answer: "I can't reach the server right now. Read the official alert text and follow local emergency instructions.",
    };
  }
}

export async function fetchGeminiVoiceAudio(
  text: string,
  language: string
): Promise<{ ok: boolean; mimeType?: string; audioBase64?: string; model?: string; voice?: string; rateLimited?: boolean }> {
  try {
    const resp = await fetchWithTimeout(
      `${getApiBase()}/api/tts`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, language }),
      },
      16000
    );
    const data = await resp.json().catch(() => ({}));
    if (resp.ok && data.mode === 'live-tts' && data.audioBase64) {
      return {
        ok: true,
        mimeType: data.mimeType || 'audio/wav',
        audioBase64: data.audioBase64,
        model: data.model,
        voice: data.voice,
      };
    }
    return { ok: false, rateLimited: Boolean(data?.rateLimited) };
  } catch {
    return { ok: false };
  }
}

export async function checkSupplyPhoto(payload: {
  imageBase64: string;
  mimeType: string;
  householdCount: number;
  language: string;
}): Promise<{
  ok: boolean;
  configured?: boolean;
  error?: string;
  result?: {
    summary: string;
    detected: { name: string; estimatedQty: number; unit: string; category: string }[];
    missing: string[];
  };
}> {
  try {
    const resp = await fetchWithTimeout(
      `${getApiBase()}/api/audit-stock-photo`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      15000
    );
    const data = await resp.json();
    if (!resp.ok) {
      return { ok: false, configured: data.configured, error: data.error || 'Photo check failed.' };
    }
    return { ok: true, ...data };
  } catch {
    return {
      ok: false,
      error: 'Server is offline. Start node server/index.mjs with GEMINI_API_KEY in .env to run photo checks.',
    };
  }
}
