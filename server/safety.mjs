import { ALLOWED_IMAGE_MIMES, MAX_IMAGE_BYTES, MAX_SHELTER_RADIUS_KM } from './config.mjs';

export function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (v) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function parseCoords(rawLat, rawLon) {
  if (rawLat === undefined || rawLat === '' || rawLon === undefined || rawLon === '') {
    return { ok: false, error: 'Missing required lat or lon query parameters.' };
  }
  const lat = Number(rawLat);
  const lon = Number(rawLon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return { ok: false, error: 'Invalid coordinates: lat must be in [-90, 90] and lon in [-180, 180].' };
  }
  return { ok: true, lat, lon };
}

export function sanitizeUntrustedText(value, maxLen = 6000) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
    .replace(/<\/?untrusted_official_alert>/gi, '')
    .trim()
    .slice(0, maxLen);
}

export function wrapUntrustedAlert(text) {
  return `<untrusted_official_alert>\n${sanitizeUntrustedText(text, 6000)}\n</untrusted_official_alert>`;
}

export function validateLanguage(raw) {
  const code = String(raw || 'en').toLowerCase();
  if (code === 'hi' || code === 'de' || code === 'en') return code;
  return 'en';
}

export function validateImagePayload(imageBase64, mimeType) {
  if (!imageBase64 || typeof imageBase64 !== 'string') {
    return { ok: false, status: 400, error: 'Missing imageBase64 payload.' };
  }
  const dataUrlMatch = imageBase64.match(/^data:([^;]+);base64,/i);
  const inferredMime = (mimeType || dataUrlMatch?.[1] || '').toLowerCase().trim();
  if (!ALLOWED_IMAGE_MIMES.has(inferredMime)) {
    return {
      ok: false,
      status: 400,
      error: `Unsupported image MIME type "${inferredMime || 'unknown'}". Allowed: image/jpeg, image/png, image/webp.`,
    };
  }
  const cleanB64 = imageBase64.replace(/^data:[^;]+;base64,/i, '').replace(/\s+/g, '');
  if (!cleanB64 || !/^[A-Za-z0-9+/=]+$/.test(cleanB64)) {
    return { ok: false, status: 400, error: 'Invalid base64 image encoding.' };
  }
  const byteSize = Math.floor((cleanB64.length * 3) / 4) - (cleanB64.endsWith('==') ? 2 : cleanB64.endsWith('=') ? 1 : 0);
  if (byteSize > MAX_IMAGE_BYTES) {
    return {
      ok: false,
      status: 413,
      error: `Image exceeds ${MAX_IMAGE_BYTES / (1024 * 1024)} MB limit.`,
    };
  }
  return { ok: true, cleanB64, mimeType: inferredMime, byteSize };
}

export function filterSheltersByProximity(shelters, lat, lon, maxKm = MAX_SHELTER_RADIUS_KM) {
  if (!Array.isArray(shelters)) return [];
  return shelters
    .filter((s) => {
      if (!s || typeof s.name !== 'string' || !s.name.trim()) return false;
      const sLat = Number(s.lat);
      const sLon = Number(s.lon);
      if (!Number.isFinite(sLat) || !Number.isFinite(sLon)) return false;
      if (sLat < -90 || sLat > 90 || sLon < -180 || sLon > 180) return false;
      return haversineKm(lat, lon, sLat, sLon) <= maxKm;
    })
    .map((s) => {
      const dist = haversineKm(lat, lon, Number(s.lat), Number(s.lon));
      return {
        ...s,
        lat: Number(s.lat),
        lon: Number(s.lon),
        distanceKm: Number(dist.toFixed(2)),
        etaMinWalk: Math.max(2, Math.round(dist * 12)),
        etaMinDrive: Math.max(2, Math.round(dist * 2.5)),
      };
    })
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

export function safeJsonParse(text) {
  if (!text || typeof text !== 'string') return null;
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    return null;
  }
}

export function validateTranslationPlan(parsed, fallbackSource) {
  if (!parsed || typeof parsed !== 'object') return { ok: false, error: 'Response is not a JSON object.' };
  const headline = typeof parsed.headline === 'string' ? parsed.headline.trim() : '';
  const summary = typeof (parsed.plainSummary || parsed.summary) === 'string'
    ? String(parsed.plainSummary || parsed.summary).trim()
    : '';
  const steps = Array.isArray(parsed.steps) ? parsed.steps : null;
  if (!headline || !steps || steps.length === 0) {
    return { ok: false, error: 'Gemini response missing required headline or steps array.' };
  }
  const normalizedSteps = steps.slice(0, 8).map((st, idx) => ({
    id: typeof st?.id === 'string' && st.id.trim() ? st.id.trim() : `g-${idx + 1}`,
    title: typeof st?.title === 'string' && st.title.trim() ? st.title.trim() : 'Follow official guidance',
    detail: typeof st?.detail === 'string' ? st.detail.trim() : '',
    priority: ['now', 'soon', 'prepare'].includes(st?.priority) ? st.priority : 'now',
    forWho: typeof st?.forWho === 'string' && st.forWho.trim() ? st.forWho.trim() : 'Household',
    why: typeof st?.why === 'string' && st.why.trim() ? st.why.trim() : `Grounded in ${fallbackSource}.`,
    quote: typeof st?.quote === 'string' ? st.quote.trim() : '',
    suppliesToGrab: Array.isArray(st?.suppliesToGrab)
      ? st.suppliesToGrab.map((x) => String(x)).filter(Boolean).slice(0, 6)
      : [],
  }));
  const strList = (arr, limit = 6) =>
    Array.isArray(arr) ? arr.map((x) => String(x).trim()).filter(Boolean).slice(0, limit) : [];

  return {
    ok: true,
    result: {
      headline,
      plainSummary: summary,
      summary,
      whatIsHappening: typeof parsed.whatIsHappening === 'string' ? parsed.whatIsHappening.trim() : summary,
      whoMayBeAffected: typeof parsed.whoMayBeAffected === 'string' ? parsed.whoMayBeAffected.trim() : '',
      spokenScript: typeof parsed.spokenScript === 'string' && parsed.spokenScript.trim()
        ? parsed.spokenScript.trim()
        : headline,
      steps: normalizedSteps,
      whatNotToDo: strList(parsed.whatNotToDo),
      uncertainties: strList(parsed.uncertainties),
      missingInfo: strList(parsed.missingInfo),
    },
  };
}

export async function fetchWithRetry(url, options = {}, { timeoutMs = 5500, retries = 1, retryDelayMs = 350 } = {}) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const resp = await fetch(url, { ...options, signal: AbortSignal.timeout(timeoutMs) });
      if (resp.status >= 500 && attempt < retries) {
        await new Promise((r) => setTimeout(r, retryDelayMs));
        continue;
      }
      return resp;
    } catch (err) {
      lastErr = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, retryDelayMs));
        continue;
      }
    }
  }
  throw lastErr || new Error('Request failed');
}
