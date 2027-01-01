export type Language = 'en' | 'hi' | 'de';

export type TabId = 'now' | 'prepare' | 'guides' | 'family';

export type AlertMode = 'live' | 'flood-test' | 'tsunami-test' | 'heat-test';

export type CheckInStatus = 'safe' | 'need_help' | 'pending';

export interface HouseholdMember {
  id: string;
  name: string;
  role: 'self' | 'elderly' | 'child' | 'adult' | 'pet';
  age: number;
  note: string;
  status: CheckInStatus;
  updatedAt: string;
}

export interface LiveDwdAlert {
  id: string;
  eventEn: string;
  eventDe: string;
  headlineEn: string;
  headlineDe: string;
  descriptionEn: string;
  descriptionDe: string;
  instructionEn: string;
  instructionDe: string;
  severity: string;
  urgency: string;
  onset: string;
  expires: string;
  status: string;
}

export interface ActionStep {
  id: string;
  title: string;
  detail: string;
  priority: 'now' | 'soon' | 'prepare';
  forWho: string;
}

export interface Shelter {
  id: string;
  name: string;
  type: 'hospital' | 'fire_station' | 'shelter';
  lat: number;
  lon: number;
  address: string;
  note: string;
  distanceKm: number;
  etaMinWalk: number;
}

export interface SupplyItem {
  id: string;
  name: string;
  category: 'water' | 'food' | 'medical' | 'power' | 'documents' | 'pets';
  have: number;
  target: number;
  unit: string;
  expiresAt?: string;
}

export interface LiveHazardData {
  fetchedAt: string;
  sources: { weather: string; flood: string; seismic: string };
  weather: {
    temperatureC: number;
    apparentC: number;
    humidityPct: number;
    precipitationMm: number;
    windKmh: number;
    gustsKmh: number;
    weatherCode?: number;
    heatIndexC: number;
    dailyRainMm?: number;
    dailyMaxTempC?: number;
  } | null;
  forecast?: {
    hourly: { time: string; tempC: number | null; rainPct: number; windKmh: number; code: number }[];
    daily: { date: string; maxC: number | null; minC: number | null; rainMm: number; rainPct: number; code: number }[];
  };
  hydrology: {
    antecedentPrecipIndexMm: number;
    riverDischargeM3s: number;
    riverDischargeMeanM3s: number;
    riverRatio: number;
    dischargeForecast7d: number[];
  };
  physicsReference: {
    tsunamiDeepWaterSpeedKmh: number;
    formula: string;
  };
  earthquakes: {
    id: string;
    mag: number;
    place: string;
    time: string;
    distanceKm: number;
  }[];
  riskModel: {
    index: number;
    level: 'low' | 'moderate' | 'elevated';
    breakdown: {
      floodRisk: number;
      heatRisk: number;
      windRisk: number;
      seismicRisk: number;
    };
    disclaimer: string;
  };
}

export interface CachedAlertSnapshot {
  source: string;
  location: string;
  fetchedAt: string;
  alerts: LiveDwdAlert[];
}
