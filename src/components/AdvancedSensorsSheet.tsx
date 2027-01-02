import React, { useEffect, useState } from 'react';
import { Linking, Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Droplets, ExternalLink, Newspaper, RefreshCw, Wind } from 'lucide-react-native';
import { Language, LiveHazardData } from '../lib/types';
import { COPY } from '../lib/i18n';
import { getApiBase } from '../lib/api';
import { RADIUS, SPACE, TYPE, usePalette } from '../lib/theme';
import { ScalePressable } from './ScalePressable';
import { AnimatedSparkline } from './ui/AnimatedSparkline';
import { AnimatedDonutGauge } from './ui/AnimatedDonutGauge';
import { AnimatedWeatherIcon, weatherLabel } from './ui/AnimatedWeatherIcon';

interface AdvancedSensorsSheetProps {
  visible: boolean;
  onClose: () => void;
  data: LiveHazardData | null;
  onRefresh: () => void;
  loading: boolean;
  language: Language;
  regionName?: string;
  countryCode?: string;
}

interface NewsArticle {
  id: string;
  title: string;
  source: string;
  url: string;
  publishedAt: string;
}

export const AdvancedSensorsSheet: React.FC<AdvancedSensorsSheetProps> = ({
  visible,
  onClose,
  data,
  onRefresh,
  loading,
  language,
  regionName = 'Los Angeles',
  countryCode = 'US',
}) => {
  const c = usePalette();
  const t = COPY[language];
  const isDark = c.mode === 'dark';
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [newsLoading, setNewsLoading] = useState(false);

  const cityQuery = regionName.split(',')[0].trim();

  useEffect(() => {
    if (!visible) return;
    let active = true;
    setNewsLoading(true);
    fetch(
      `${getApiBase()}/api/news?city=${encodeURIComponent(cityQuery)}&country=${encodeURIComponent(countryCode)}&lang=${encodeURIComponent(language)}`
    )
      .then((r) => (r.ok ? r.json() : { articles: [] }))
      .then((d) => {
        if (active && Array.isArray(d.articles)) setNews(d.articles);
      })
      .catch(() => {
        if (active) setNews([]);
      })
      .finally(() => {
        if (active) setNewsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [visible, cityQuery, countryCode, language]);

  const weather = data?.weather || null;
  const hourly = data?.forecast?.hourly || [];
  const daily = data?.forecast?.daily || [];
  const risk = data?.riskModel || null;
  const riskLevel = risk?.level || 'low';
  const levelColor = riskLevel === 'elevated' ? c.red : riskLevel === 'moderate' ? c.orange : c.green;

  const weekMin = daily.reduce((m, d) => (typeof d.minC === 'number' ? Math.min(m, d.minC) : m), 99);
  const weekMax = daily.reduce((m, d) => (typeof d.maxC === 'number' ? Math.max(m, d.maxC) : m), -99);
  const weekSpan = Math.max(1, weekMax - weekMin);

  const breakdownItems = [
    { label: 'Flood', val: risk?.breakdown?.floodRisk ?? 0, max: 35, color: c.blue },
    { label: 'Heat', val: risk?.breakdown?.heatRisk ?? 0, max: 25, color: c.orange },
    { label: 'Wind', val: risk?.breakdown?.windRisk ?? 0, max: 25, color: '#5E5CE6' },
    { label: 'Seismic', val: risk?.breakdown?.seismicRisk ?? 0, max: 15, color: c.red },
  ];

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={[styles.root, { backgroundColor: c.bg }]} edges={['top', 'bottom']}>
        <View style={[styles.header, { borderBottomColor: c.separator, backgroundColor: c.surface }]}>
          <Text style={[TYPE.headline, { color: c.label }]}>Weather &amp; News</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <ScalePressable onPress={onRefresh} disabled={loading} accessibilityLabel="Refresh weather">
              <RefreshCw size={18} color={c.blue} strokeWidth={2.1} />
            </ScalePressable>
            <ScalePressable onPress={onClose} style={styles.doneBtn}>
              <Text style={[TYPE.headline, { color: c.blue }]}>{t.actions.done}</Text>
            </ScalePressable>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
          {/* Hero Current Conditions Widget */}
          <View style={[styles.heroCard, { backgroundColor: c.surface }]}>
            <View style={styles.heroTop}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.heroCity, { color: c.labelSecondary }]}>{regionName}</Text>
                <Text style={[styles.heroTemp, { color: c.label }]}>
                  {weather ? `${Math.round(weather.temperatureC)}°` : '--'}
                </Text>
                <Text style={[styles.heroCond, { color: c.labelSecondary }]}>
                  {weather
                    ? `${weatherLabel(weather.weatherCode ?? 0)} · Feels ${Math.round(weather.apparentC)}°`
                    : 'Loading conditions...'}
                </Text>
              </View>
              <AnimatedWeatherIcon code={weather?.weatherCode ?? 0} size={68} isDark={isDark} />
            </View>

            {weather && (
              <View style={[styles.heroStats, { borderTopColor: c.separator }]}>
                <View style={styles.heroStatItem}>
                  <Wind size={14} color={c.labelSecondary} strokeWidth={2} />
                  <Text style={[styles.heroStatVal, { color: c.label }]}>
                    {Math.round(weather.windKmh)} km/h
                  </Text>
                  <Text style={[styles.heroStatLbl, { color: c.labelTertiary }]}>
                    gusts {Math.round(weather.gustsKmh)}
                  </Text>
                </View>
                <View style={[styles.statSep, { backgroundColor: c.separator }]} />
                <View style={styles.heroStatItem}>
                  <Droplets size={14} color={c.blue} strokeWidth={2} />
                  <Text style={[styles.heroStatVal, { color: c.label }]}>
                    {Math.round(weather.humidityPct)}%
                  </Text>
                  <Text style={[styles.heroStatLbl, { color: c.labelTertiary }]}>humidity</Text>
                </View>
                <View style={[styles.statSep, { backgroundColor: c.separator }]} />
                <View style={styles.heroStatItem}>
                  <Text style={[styles.heroStatVal, { color: c.label }]}>
                    {daily[0] && typeof daily[0].minC === 'number' && typeof daily[0].maxC === 'number'
                      ? `${Math.round(daily[0].minC)}° / ${Math.round(daily[0].maxC)}°`
                      : '--'}
                  </Text>
                  <Text style={[styles.heroStatLbl, { color: c.labelTertiary }]}>low / high</Text>
                </View>
              </View>
            )}
          </View>

          {/* 12-Hour Forecast Widget */}
          {hourly.length > 0 && (
            <View style={[styles.widgetCard, { backgroundColor: c.surface }]}>
              <Text style={[styles.sectionEyebrow, { color: c.labelSecondary }]}>Next 12 hours</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.hourlyStrip}
              >
                {hourly.map((h, i) => (
                  <View
                    key={h.time || i}
                    style={[
                      styles.hourTile,
                      {
                        backgroundColor: i === 0 ? (isDark ? '#2C2C2E' : '#F2F2F7') : 'transparent',
                        borderColor: i === 0 ? c.separator : 'transparent',
                      },
                    ]}
                  >
                    <Text style={[styles.hourLbl, { color: i === 0 ? c.label : c.labelSecondary }]}>
                      {i === 0 ? 'Now' : String(h.time || '').slice(11, 16)}
                    </Text>
                    <AnimatedWeatherIcon code={h.code ?? 0} size={30} isDark={isDark} />
                    <Text style={[styles.hourTemp, { color: c.label }]}>
                      {typeof h.tempC === 'number' ? `${Math.round(h.tempC)}°` : '--'}
                    </Text>
                    <Text
                      style={[
                        styles.hourRain,
                        { color: (h.rainPct ?? 0) >= 30 ? c.blue : c.labelTertiary },
                      ]}
                    >
                      {h.rainPct ?? 0}%
                    </Text>
                  </View>
                ))}
              </ScrollView>
            </View>
          )}

          {/* 7-Day Forecast Widget with Temperature Range Bars */}
          {daily.length > 0 && (
            <View style={[styles.widgetCard, { backgroundColor: c.surface }]}>
              <Text style={[styles.sectionEyebrow, { color: c.labelSecondary }]}>7-day forecast</Text>
              <View style={styles.dailyList}>
                {daily.map((d, idx) => {
                  const label =
                    idx === 0
                      ? 'Today'
                      : new Date(`${d.date}T12:00:00`).toLocaleDateString([], { weekday: 'short' });
                  const leftPct = typeof d.minC === 'number' ? ((d.minC - weekMin) / weekSpan) * 100 : 0;
                  const widthPct =
                    typeof d.maxC === 'number' && typeof d.minC === 'number'
                      ? Math.max(10, ((d.maxC - d.minC) / weekSpan) * 100)
                      : 40;
                  return (
                    <View
                      key={d.date || idx}
                      style={[
                        styles.dailyRow,
                        idx < daily.length - 1 && {
                          borderBottomWidth: StyleSheet.hairlineWidth,
                          borderBottomColor: c.separator,
                        },
                      ]}
                    >
                      <Text style={[styles.dayName, { color: c.label }]}>{label}</Text>
                      <AnimatedWeatherIcon code={d.code ?? 0} size={24} isDark={isDark} />
                      <Text
                        style={[
                          styles.dayRain,
                          { color: (d.rainPct ?? 0) >= 30 ? c.blue : c.labelTertiary },
                        ]}
                      >
                        {d.rainPct ?? 0}%
                      </Text>
                      <Text style={[styles.dayTempMin, { color: c.labelSecondary }]}>
                        {typeof d.minC === 'number' ? `${Math.round(d.minC)}°` : ''}
                      </Text>
                      <View style={[styles.barTrack, { backgroundColor: c.fill }]}>
                        <View
                          style={[
                            styles.barFill,
                            {
                              left: `${leftPct}%`,
                              width: `${widthPct}%`,
                              backgroundColor:
                                (d.maxC ?? 0) >= 28 ? c.orange : (d.rainPct ?? 0) >= 50 ? c.blue : c.label,
                            },
                          ]}
                        />
                      </View>
                      <Text style={[styles.dayTempMax, { color: c.label }]}>
                        {typeof d.maxC === 'number' ? `${Math.round(d.maxC)}°` : ''}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          {/* Live Exposure Donut Widget (adapted from beUI Native Donut) */}
          {risk && (
            <View style={[styles.widgetCard, { backgroundColor: c.surface }]}>
              <Text style={[styles.sectionEyebrow, { color: c.labelSecondary }]}>
                Sensor exposure summary
              </Text>
              <View style={styles.donutRow}>
                <AnimatedDonutGauge
                  value={risk.index}
                  max={100}
                  size={112}
                  thickness={10}
                  color={levelColor}
                  trackColor={c.fill}
                  label={String(risk.index)}
                  sublabel={riskLevel}
                  labelColor={c.label}
                  sublabelColor={levelColor}
                />
                <View style={styles.breakdownCol}>
                  {breakdownItems.map((b) => (
                    <View key={b.label} style={styles.breakItem}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <View style={[styles.dot, { backgroundColor: b.color }]} />
                        <Text style={[styles.breakLbl, { color: c.labelSecondary }]}>{b.label}</Text>
                      </View>
                      <Text style={[styles.breakVal, { color: c.label }]}>
                        +{b.val}
                        <Text style={{ color: c.labelTertiary, fontWeight: '400' }}>/{b.max}</Text>
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
              <Text style={[TYPE.caption, { color: c.labelTertiary, marginTop: 12, lineHeight: 16 }]}>
                Public sensor summary only. Not an official warning or disaster prediction.
              </Text>
            </View>
          )}

          {/* Live River Discharge Sparkline Widget */}
          {data?.hydrology?.dischargeForecast7d && data.hydrology.dischargeForecast7d.length >= 2 && (
            <View style={[styles.widgetCard, { backgroundColor: c.surface }]}>
              <View style={styles.rowBetween}>
                <Text style={[styles.sectionEyebrow, { color: c.labelSecondary, marginBottom: 0 }]}>
                  River discharge (7d)
                </Text>
                <Text style={[styles.riverBadge, { color: c.blue }]}>
                  {data.hydrology.riverDischargeM3s.toFixed(2)} m³/s ({data.hydrology.riverRatio}x)
                </Text>
              </View>
              <View style={{ marginTop: 10 }}>
                <AnimatedSparkline
                  values={data.hydrology.dischargeForecast7d}
                  color={c.blue}
                  height={82}
                />
              </View>
            </View>
          )}

          {/* Plain-language metric explanation card */}
          <View style={[styles.widgetCard, { backgroundColor: c.surface, gap: 8 }]}>
            <Text style={[styles.sectionEyebrow, { color: c.labelSecondary, marginBottom: 2 }]}>
              What these metrics mean
            </Text>
            <Text style={[TYPE.footnote, { color: c.labelSecondary, lineHeight: 19 }]}>
              <Text style={{ fontWeight: '700', color: c.label }}>Exposure Index (0-100): </Text>
              Summary of current public sensor thresholds (not a disaster prediction).
            </Text>
            <Text style={[TYPE.footnote, { color: c.labelSecondary, lineHeight: 19 }]}>
              <Text style={{ fontWeight: '700', color: c.label }}>River ratio (m³/s): </Text>
              Current GloFAS river flow divided by the seasonal mean (1.0x is normal).
            </Text>
            <Text style={[TYPE.footnote, { color: c.labelSecondary, lineHeight: 19 }]}>
              <Text style={{ fontWeight: '700', color: c.label }}>Gusts &amp; rain: </Text>
              Peak wind gusts and precipitation probabilities from Open-Meteo.
            </Text>
          </View>

          {/* Live Weather & Disaster News Widget */}
          <View style={[styles.widgetCard, { backgroundColor: c.surface, paddingBottom: 6 }]}>
            <View style={styles.rowBetween}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Newspaper size={14} color={c.labelSecondary} strokeWidth={2} />
                <Text style={[styles.sectionEyebrow, { color: c.labelSecondary, marginBottom: 0 }]}>
                  Latest news · {cityQuery}
                </Text>
              </View>
              <Text style={[TYPE.caption, { color: c.labelTertiary }]}>
                {newsLoading ? 'Updating...' : `${news.length}`}
              </Text>
            </View>

            {news.length === 0 ? (
              <Text style={[TYPE.footnote, { color: c.labelSecondary, paddingVertical: 14 }]}>
                {newsLoading
                  ? 'Fetching live headlines...'
                  : 'Connect to the API server to load live local headlines.'}
              </Text>
            ) : (
              <View style={{ marginTop: 8 }}>
                {news.slice(0, 6).map((a, idx) => (
                  <ScalePressable
                    key={a.id}
                    onPress={() => Linking.openURL(a.url)}
                    style={[
                      styles.newsRow,
                      idx < Math.min(6, news.length) - 1 && {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: c.separator,
                      },
                    ]}
                  >
                    <View style={{ flex: 1, gap: 4 }}>
                      <Text
                        style={[TYPE.subheadline, { color: c.label, fontWeight: '500', lineHeight: 20 }]}
                        numberOfLines={2}
                      >
                        {a.title}
                      </Text>
                      <Text style={[TYPE.caption, { color: c.labelTertiary }]}>
                        {a.source}
                      </Text>
                    </View>
                    <ExternalLink size={14} color={c.labelTertiary} />
                  </ScalePressable>
                ))}
              </View>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACE.xl,
    paddingVertical: SPACE.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  doneBtn: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 4 },
  body: { padding: SPACE.lg, gap: SPACE.lg, paddingBottom: 48 },
  heroCard: { borderRadius: RADIUS.group, padding: 20, gap: 16 },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  heroCity: { fontSize: 13.5, fontWeight: '600', letterSpacing: 0.1 },
  heroTemp: { fontSize: 54, fontWeight: '300', letterSpacing: -2, lineHeight: 60, marginTop: 2, fontVariant: ['tabular-nums'] },
  heroCond: { fontSize: 15, fontWeight: '500', marginTop: 2 },
  heroStats: { flexDirection: 'row', alignItems: 'center', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 14 },
  heroStatItem: { flex: 1, alignItems: 'center', gap: 2 },
  heroStatVal: { fontSize: 14.5, fontWeight: '600', fontVariant: ['tabular-nums'] },
  heroStatLbl: { fontSize: 11, fontWeight: '500' },
  statSep: { width: StyleSheet.hairlineWidth, height: 28 },
  widgetCard: { borderRadius: RADIUS.group, padding: 18 },
  sectionEyebrow: { fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 12 },
  hourlyStrip: { gap: 8, paddingVertical: 2 },
  hourTile: {
    width: 68,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 12,
    alignItems: 'center',
    gap: 6,
  },
  hourLbl: { fontSize: 11.5, fontWeight: '600' },
  hourTemp: { fontSize: 15.5, fontWeight: '600', fontVariant: ['tabular-nums'] },
  hourRain: { fontSize: 11, fontWeight: '600', fontVariant: ['tabular-nums'] },
  dailyList: { gap: 2 },
  dailyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 46,
    gap: 10,
  },
  dayName: { width: 46, fontSize: 14.5, fontWeight: '600' },
  dayRain: { width: 32, fontSize: 11.5, fontWeight: '600', fontVariant: ['tabular-nums'] },
  dayTempMin: { width: 28, fontSize: 14, textAlign: 'right', fontVariant: ['tabular-nums'] },
  barTrack: { flex: 1, height: 5, borderRadius: 3, overflow: 'hidden', position: 'relative' },
  barFill: { position: 'absolute', top: 0, bottom: 0, borderRadius: 3 },
  dayTempMax: { width: 28, fontSize: 14, fontWeight: '600', textAlign: 'right', fontVariant: ['tabular-nums'] },
  donutRow: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  breakdownCol: { flex: 1, gap: 10 },
  breakItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  breakLbl: { fontSize: 13.5, fontWeight: '500' },
  breakVal: { fontSize: 13.5, fontWeight: '700', fontVariant: ['tabular-nums'] },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  riverBadge: { fontSize: 12.5, fontWeight: '600', fontVariant: ['tabular-nums'] },
  newsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
  },
});
