import * as Location from 'expo-location';
import { RegionPreset } from '../data/presets';

const COUNTRY_EMERGENCY_MAP: Record<
  string,
  { primary: string; sourceLabel: string; numbers: { label: string; number: string; note: string }[] }
> = {
  US: {
    primary: '911',
    sourceLabel: 'US National Weather Service',
    numbers: [
      { label: 'Fire, rescue and police', number: '911', note: 'US-wide emergency' },
      { label: 'Crisis lifeline', number: '988', note: '24/7 mental health support' },
      { label: 'Local services', number: '311', note: 'Shelters and non-emergency' },
    ],
  },
  CA: {
    primary: '911',
    sourceLabel: 'UN/EC GDACS + USGS',
    numbers: [
      { label: 'Fire, rescue and police', number: '911', note: 'Canada-wide emergency' },
      { label: 'Crisis helpline', number: '988', note: '24/7 support' },
    ],
  },
  DE: {
    primary: '112',
    sourceLabel: 'DWD (BrightSky API)',
    numbers: [
      { label: 'Fire, rescue and medical', number: '112', note: 'EU-wide emergency' },
      { label: 'Police', number: '110', note: 'Immediate police help' },
      { label: 'Medical on-call', number: '116117', note: 'Urgent non-emergency care' },
    ],
  },
  GB: {
    primary: '999',
    sourceLabel: 'UN/EC GDACS + USGS',
    numbers: [
      { label: 'Emergency services', number: '999', note: 'UK emergency' },
      { label: 'EU fallback', number: '112', note: 'Works on UK mobile networks' },
      { label: 'Non-emergency health', number: '111', note: 'NHS 24/7 urgent care' },
    ],
  },
  IN: {
    primary: '112',
    sourceLabel: 'UN/EC GDACS + USGS',
    numbers: [
      { label: 'National emergency', number: '112', note: 'India-wide emergency' },
      { label: 'Police', number: '100', note: 'Immediate police help' },
      { label: 'Ambulance', number: '108', note: 'Emergency medical response' },
    ],
  },
  JP: {
    primary: '119',
    sourceLabel: 'UN/EC GDACS + USGS',
    numbers: [
      { label: 'Fire and ambulance', number: '119', note: 'Japan fire and medical' },
      { label: 'Police', number: '110', note: 'Immediate police help' },
    ],
  },
  AU: {
    primary: '000',
    sourceLabel: 'UN/EC GDACS + USGS',
    numbers: [
      { label: 'Emergency services', number: '000', note: 'Australia Triple Zero' },
      { label: 'Mobile fallback', number: '112', note: 'Works when out of home network' },
    ],
  },
  NZ: {
    primary: '111',
    sourceLabel: 'UN/EC GDACS + USGS',
    numbers: [{ label: 'Emergency services', number: '111', note: 'New Zealand emergency' }],
  },
  BR: {
    primary: '193',
    sourceLabel: 'UN/EC GDACS + USGS',
    numbers: [
      { label: 'Fire and rescue', number: '193', note: 'Brazil fire/rescue' },
      { label: 'Ambulance (SAMU)', number: '192', note: 'Medical emergency' },
      { label: 'Police', number: '190', note: 'Military police' },
    ],
  },
};

export function resolveCountryEmergency(isoCountryCode?: string | null) {
  const code = String(isoCountryCode || '').toUpperCase();
  return (
    COUNTRY_EMERGENCY_MAP[code] || {
      primary: '112',
      sourceLabel: 'UN/EC GDACS + USGS',
      numbers: [{ label: 'International emergency', number: '112', note: 'Common GSM emergency number' }],
    }
  );
}

/**
 * Uses on-device GPS + reverse geocoding to build a RegionPreset anywhere on Earth.
 * Returns a clean error message instead of throwing if permissions or GPS fail.
 */
export async function detectGpsRegion(): Promise<
  { ok: true; region: RegionPreset } | { ok: false; error: string; reason: 'denied' | 'permanent' | 'disabled' | 'timeout' | 'error' }
> {
  try {
    const servicesOn = await Location.hasServicesEnabledAsync().catch(() => true);
    if (!servicesOn) {
      return {
        ok: false,
        reason: 'disabled',
        error: 'Device location services are turned off. General emergency alerts still work using your selected city.',
      };
    }

    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status !== 'granted') {
      if (perm.canAskAgain === false) {
        return {
          ok: false,
          reason: 'permanent',
          error: 'Location permission is permanently denied. Enable it in phone Settings or pick a city below.',
        };
      }
      return {
        ok: false,
        reason: 'denied',
        error: 'Location permission denied. Pick a city from the list below — alerts remain accessible.',
      };
    }

    const pos = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('GPS_TIMEOUT')), 10000)),
    ]);
    const lat = pos.coords.latitude;
    const lon = pos.coords.longitude;

    let city = `${lat.toFixed(2)}, ${lon.toFixed(2)}`;
    let countryCode = '';
    try {
      const places = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lon });
      const first = places[0];
      if (first) {
        city = first.city || first.subregion || first.region || city;
        countryCode = String(first.isoCountryCode || '').toUpperCase();
      }
    } catch {
      // Fallback to coordinate-based routing if geocoder is offline
    }

    if (!countryCode) {
      if (lat >= 18 && lat <= 72 && lon >= -180 && lon <= -64) countryCode = 'US';
      else if (lat >= 47 && lat <= 55.5 && lon >= 5.5 && lon <= 15.5) countryCode = 'DE';
    }

    const info = resolveCountryEmergency(countryCode);
    const shortName = countryCode ? `${city}, ${countryCode}` : city;
    return {
      ok: true,
      region: {
        id: 'gps-current',
        name: `${shortName} (GPS)`,
        shortName,
        countryCode: countryCode || 'GLOBAL',
        lat,
        lon,
        primaryEmergency: info.primary,
        sourceLabel: info.sourceLabel,
        emergencyNumbers: info.numbers,
      },
    };
  } catch (err) {
    const isTimeout = err instanceof Error && err.message === 'GPS_TIMEOUT';
    return {
      ok: false,
      reason: isTimeout ? 'timeout' : 'error',
      error: isTimeout
        ? 'GPS lookup timed out. Pick a city below or try again outside.'
        : 'Could not read GPS location. Check device location services.',
    };
  }
}
