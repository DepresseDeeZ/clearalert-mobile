import React, { useEffect, useState } from 'react';
import { Linking, Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ExternalLink, Newspaper, RefreshCw } from 'lucide-react-native';
import { Language, LiveHazardData } from '../lib/types';
import { COPY } from '../lib/i18n';
import { getApiBase } from '../lib/api';
import { RADIUS, SPACE, TYPE, usePalette } from '../lib/theme';
import { ScalePressable } from './ScalePressable';
import { AnimatedSparkline } from './ui/AnimatedSparkline';

interface AdvancedSensorsSheetProps {
  visible: boolean;
  onClose: () => void;
  data: LiveHazardData | null;
  onRefresh: () => void;
  loading: boolean;
  language: Language;
  regionName?: string;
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
}) => {
  const c = usePalette();
  const t = COPY[language];
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [newsLoading, setNewsLoading] = useState(false);

  const cityQuery = regionName.split(',')[0].trim();

  useEffect(() => {
    if (!visible) return;
    let active = true;
    setNewsLoading(true);
    fetch(`${getApiBase()}/api/news?city=${encodeURIComponent(cityQuery)}`)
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
  }, [visible, cityQuery]);

  const riskLevel = data?.riskModel?.level;
  const levelColor = riskLevel === 'elevated' ? c.red : riskLevel === 'moderate' ? c.orange : c.green;
  const hourly = data?.forecast?.hourly || [];
  const daily = data?.forecast?.daily || [];

  const rows = [
    { label: 'Statistical index', val: data?.riskModel ? `${data.riskModel.index} / 100 (${data.riskModel.level})` : 'Unavailable', color: levelColor },
    { label: 'Temperature', val: data?.weather ? `${data.weather.temperatureC.toFixed(1)} °C` : 'Unavailable' },
    { label: 'Wind / gusts', val: data?.weather ? `${Math.round(data.weather.windKmh)} / ${Math.round(data.weather.gustsKmh)} km/h` : 'Unavailable' },
    { label: 'Humidity', val: data?.weather ? `${Math.round(data.weather.humidityPct)}%` : 'Unavailable' },
    { label: 'River discharge (GloFAS)', val: data?.hydrology ? `${data.hydrology.riverDischargeM3s.toFixed(2)} m³/s (${data.hydrology.riverRatio}x)` : 'Unavailable' },
    { label: 'USGS quakes (24h, 600 km)', val: data?.earthquakes ? `${data.earthquakes.length}` : 'Unavailable' },
  ];

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={[styles.root, { backgroundColor: c.bg }]} edges={['top', 'bottom']}>
        <View style={[styles.header, { borderBottomColor: c.separator, backgroundColor: c.surface }]}>
          <Text style={[TYPE.headline, { color: c.label }]}>Weather, Forecast &amp; News</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <ScalePressable onPress={onRefresh} disabled={loading} accessibilityLabel="Refresh sensors">
              <RefreshCw size={18} color={c.blue} strokeWidth={2.2} />
            </ScalePressable>
            <ScalePressable onPress={onClose} style={styles.doneBtn}>
              <Text style={[TYPE.headline, { color: c.blue }]}>{t.actions.done}</Text>
            </ScalePressable>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.body}>
          {/* 12-Hour Forecast Strip */}
          {hourly.length > 0 && (
            <View style={[styles.infoBox, { backgroundColor: c.surface }]}>
              <Text style={[styles.label, { color: c.labelSecondary, marginBottom: 8 }]}>
                Next 12 hours · {cityQuery}
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {hourly.map((h, i) => (
                  <View key={h.time || i} style={[styles.hourTile, { backgroundColor: c.fill }]}>
                    <Text style={[styles.hourLbl, { color: c.labelSecondary }]}>
                      {i === 0 ? 'Now' : String(h.time || '').slice(11, 16)}
                    </Text>
                    <Text style={[styles.hourTemp, { color: c.label }]}>
                      {typeof h.tempC === 'number' ? `${Math.round(h.tempC)}°` : 'n/a'}
                    </Text>
                    <Text style={[styles.hourRain, { color: c.blue }]}>{h.rainPct ?? 0}%</Text>
                  </View>
                ))}
              </ScrollView>
            </View>
          )}

          {/* 7-Day Forecast */}
          {daily.length > 0 && (
            <View style={[styles.group, { backgroundColor: c.surface }]}>
              <Text style={[styles.groupHead, { color: c.labelSecondary }]}>7-day forecast</Text>
              {daily.map((d, idx) => {
                const label =
                  idx === 0
                    ? 'Today'
                    : new Date(`${d.date}T12:00:00`).toLocaleDateString([], { weekday: 'short' });
                return (
                  <View
                    key={d.date || idx}
                    style={[
                      styles.row,
                      idx < daily.length - 1 && {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: c.separator,
                      },
                    ]}
                  >
                    <Text style={[TYPE.subheadline, { color: c.label, fontWeight: '600', width: 54 }]}>
                      {label}
                    </Text>
                    <Text style={[TYPE.caption, { color: c.blue, width: 40 }]}>{d.rainPct ?? 0}%</Text>
                    <Text style={[styles.val, { color: c.label }]}>
                      {typeof d.minC === 'number' ? `${Math.round(d.minC)}°` : ''} /{' '}
                      {typeof d.maxC === 'number' ? `${Math.round(d.maxC)}°` : ''}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}

          {/* Live Weather & Disaster News */}
          <View style={[styles.group, { backgroundColor: c.surface }]}>
            <View style={styles.newsHead}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Newspaper size={14} color={c.labelSecondary} strokeWidth={2} />
                <Text style={[styles.label, { color: c.labelSecondary }]}>
                  Latest news · {cityQuery}
                </Text>
              </View>
              <Text style={[TYPE.caption, { color: c.labelSecondary }]}>
                {newsLoading ? 'Loading...' : `${news.length}`}
              </Text>
            </View>
            {news.length === 0 ? (
              <Text style={[TYPE.footnote, { color: c.labelSecondary, padding: SPACE.lg }]}>
                {newsLoading ? 'Fetching live Google News headlines...' : 'Connect to the API server for live local headlines.'}
              </Text>
            ) : (
              news.slice(0, 5).map((a, idx) => (
                <ScalePressable
                  key={a.id}
                  onPress={() => Linking.openURL(a.url)}
                  style={[
                    styles.newsRow,
                    idx < Math.min(5, news.length) - 1 && {
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: c.separator,
                    },
                  ]}
                >
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={[TYPE.subheadline, { color: c.label, fontWeight: '500', lineHeight: 19 }]} numberOfLines={2}>
                      {a.title}
                    </Text>
                    <Text style={[TYPE.caption, { color: c.labelSecondary }]}>
                      {a.source}
                    </Text>
                  </View>
                  <ExternalLink size={14} color={c.labelTertiary} />
                </ScalePressable>
              ))
            )}
          </View>

          {data?.hydrology?.dischargeForecast7d && data.hydrology.dischargeForecast7d.length >= 2 && (
            <View style={[styles.infoBox, { backgroundColor: c.surface }]}>
              <Text style={[styles.label, { color: c.labelSecondary }]}>
                7-day river discharge (m³/s, GloFAS)
              </Text>
              <AnimatedSparkline
                values={data.hydrology.dischargeForecast7d}
                color={c.blue}
                height={76}
              />
            </View>
          )}

          <View style={[styles.group, { backgroundColor: c.surface }]}>
            {rows.map((r, idx) => (
              <View
                key={r.label}
                style={[
                  styles.row,
                  idx < rows.length - 1 && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: c.separator,
                  },
                ]}
              >
                <Text style={[TYPE.subheadline, { color: c.labelSecondary }]}>{r.label}</Text>
                <Text style={[styles.val, { color: r.color || c.label }]}>{r.val}</Text>
              </View>
            ))}
          </View>

          <View style={[styles.infoBox, { backgroundColor: c.surface }]}>
            <Text style={[styles.label, { color: c.labelSecondary }]}>Formulas</Text>
            <Text style={[TYPE.footnote, { color: c.label, fontWeight: '600', lineHeight: 19 }]}>
              {data?.physicsReference?.formula || 'API_d = 0.85 * API_{d-1} + P_d | NOAA Rothfusz | c = sqrt(g * h)'}
            </Text>
            <Text style={[TYPE.footnote, { color: c.labelSecondary, lineHeight: 19, marginTop: 6 }]}>
              These values summarize public sensors only. They are not official warnings and never predict disasters.
            </Text>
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
  body: { padding: SPACE.lg, gap: SPACE.lg, paddingBottom: 40 },
  group: { borderRadius: RADIUS.group, overflow: 'hidden' },
  groupHead: { fontSize: 11.5, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5, paddingHorizontal: SPACE.lg, paddingTop: 12, paddingBottom: 4 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 48,
    paddingHorizontal: SPACE.lg,
  },
  newsHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACE.lg,
    paddingTop: 12,
    paddingBottom: 6,
  },
  newsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: SPACE.lg,
    paddingVertical: 12,
  },
  hourTile: {
    width: 62,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 4,
  },
  hourLbl: { fontSize: 11, fontWeight: '600' },
  hourTemp: { fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
  hourRain: { fontSize: 11, fontWeight: '600', fontVariant: ['tabular-nums'] },
  val: { fontSize: 14.5, fontWeight: '700', fontVariant: ['tabular-nums'] },
  infoBox: { borderRadius: RADIUS.group, padding: SPACE.lg, gap: 4 },
  label: { fontSize: 11.5, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
});
