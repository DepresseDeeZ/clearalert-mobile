import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Activity, CloudRain, Droplets, Info, RefreshCw, Thermometer, Wind } from 'lucide-react-native';
import { LiveHazardData } from '../lib/types';
import { THEME } from '../lib/theme';
import { ScalePressable } from './ScalePressable';

interface MonitorScreenProps {
  data: LiveHazardData | null;
  onRefresh: () => void;
}

export const MonitorScreen: React.FC<MonitorScreenProps> = ({ data, onRefresh }) => {
  const levelColor =
    data?.riskModel.level === 'elevated'
      ? THEME.urgent
      : data?.riskModel.level === 'moderate'
      ? THEME.watch
      : THEME.ready;

  return (
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Regional Risk &amp; Telemetry</Text>
          <Text style={styles.sub}>Open-Meteo Weather + GloFAS Flood + USGS</Text>
        </View>
        <ScalePressable onPress={onRefresh} style={styles.refreshBtn}>
          <RefreshCw size={14} color={THEME.ink} />
        </ScalePressable>
      </View>

      {/* Bento 2x2 Metrics */}
      <View style={styles.grid}>
        <View style={styles.tile}>
          <Thermometer size={16} color={THEME.watch} />
          <Text style={styles.tileVal}>{data ? `${data.weather.temperatureC.toFixed(1)}°C` : '—'}</Text>
          <Text style={styles.tileLabel}>Heat Index {data ? `${data.weather.heatIndexC}°C` : '—'}</Text>
        </View>
        <View style={styles.tile}>
          <Wind size={16} color={THEME.ready} />
          <Text style={styles.tileVal}>{data ? `${Math.round(data.weather.gustsKmh)} km/h` : '—'}</Text>
          <Text style={styles.tileLabel}>Gusts &bull; Wind {data ? `${Math.round(data.weather.windKmh)}` : '—'}</Text>
        </View>
        <View style={styles.tile}>
          <CloudRain size={16} color={THEME.official} />
          <Text style={styles.tileVal}>{data ? `${data.hydrology.antecedentPrecipIndexMm} mm` : '—'}</Text>
          <Text style={styles.tileLabel}>API Soil Saturation</Text>
        </View>
        <View style={styles.tile}>
          <Droplets size={16} color={THEME.official} />
          <Text style={styles.tileVal}>{data ? `${data.hydrology.riverDischargeM3s.toFixed(2)}` : '—'}</Text>
          <Text style={styles.tileLabel}>River m³/s ({data ? `${data.hydrology.riverRatio}×` : '—'} avg)</Text>
        </View>
      </View>

      {/* Risk Index Card */}
      <View style={[styles.card, { borderColor: levelColor }]}>
        <View style={styles.riskHead}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Activity size={16} color={levelColor} />
            <Text style={styles.sectionTitle}>Statistical Risk Index</Text>
          </View>
          <Text style={[styles.riskBadge, { color: levelColor }]}>
            {data ? `${data.riskModel.index}/100 ${data.riskModel.level.toUpperCase()}` : '—'}
          </Text>
        </View>

        <View style={styles.formulaBox}>
          <Text style={styles.formulaText}>
            {data?.physicsReference.formula || 'API_d = 0.85·API_{d-1} + P_d | c = √(g·h) | NOAA Rothfusz'}
          </Text>
          <Text style={styles.formulaSub}>
            Deep-water tsunami speed reference: {data?.physicsReference.tsunamiDeepWaterSpeedKmh ?? 713} km/h at 4,000m depth.
          </Text>
        </View>

        <View style={{ flexDirection: 'row', gap: 6, alignItems: 'flex-start' }}>
          <Info size={14} color={THEME.inkMuted} style={{ marginTop: 2 }} />
          <Text style={styles.disclaimer}>
            {data?.riskModel.disclaimer || 'Statistical Risk Model — Not an Official Warning.'}
          </Text>
        </View>
      </View>

      {/* USGS Earthquakes */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>USGS Seismic (24h &bull; 600 km radius)</Text>
        {!data || data.earthquakes.length === 0 ? (
          <Text style={styles.calmText}>No M2.5+ earthquakes detected near Paderborn.</Text>
        ) : (
          data.earthquakes.map((q) => (
            <View key={q.id} style={styles.quakeRow}>
              <Text style={styles.mag}>M{q.mag.toFixed(1)}</Text>
              <Text style={styles.place} numberOfLines={1}>{q.place}</Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll: { padding: 16, gap: 12, paddingBottom: 32 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 18, fontWeight: '800', color: THEME.ink },
  sub: { fontSize: 12, color: THEME.inkMuted },
  refreshBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: THEME.border,
    backgroundColor: THEME.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: {
    width: '48.2%',
    backgroundColor: THEME.surface,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: THEME.radiusCard,
    padding: 15,
    gap: 6,
  },
  tileVal: { fontSize: 21, fontWeight: '800', color: THEME.ink, fontVariant: ['tabular-nums'] },
  tileLabel: { fontSize: 11.5, color: THEME.inkMuted, fontWeight: '500' },
  card: {
    backgroundColor: THEME.surface,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: THEME.radiusCard,
    padding: 16,
    gap: 10,
  },
  riskHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: THEME.ink },
  riskBadge: { fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] },
  formulaBox: {
    backgroundColor: THEME.bg,
    borderRadius: THEME.radiusInner,
    borderWidth: 1,
    borderColor: THEME.border,
    padding: 12,
    gap: 4,
  },
  formulaText: { fontSize: 11.5, fontWeight: '700', color: THEME.inkSecondary },
  formulaSub: { fontSize: 11, color: THEME.inkMuted },
  disclaimer: { flex: 1, fontSize: 11.5, color: THEME.inkMuted, lineHeight: 16 },
  calmText: { fontSize: 13, fontWeight: '600', color: THEME.ready },
  quakeRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  mag: { fontSize: 13, fontWeight: '800', color: THEME.watch, fontVariant: ['tabular-nums'] },
  place: { flex: 1, fontSize: 13, color: THEME.ink },
});
