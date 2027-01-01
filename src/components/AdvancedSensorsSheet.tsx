import React from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RefreshCw } from 'lucide-react-native';
import { Language, LiveHazardData } from '../lib/types';
import { COPY } from '../lib/i18n';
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
}

export const AdvancedSensorsSheet: React.FC<AdvancedSensorsSheetProps> = ({
  visible,
  onClose,
  data,
  onRefresh,
  loading,
  language,
}) => {
  const c = usePalette();
  const t = COPY[language];
  const riskLevel = data?.riskModel?.level;
  const levelColor = riskLevel === 'elevated' ? c.red : riskLevel === 'moderate' ? c.orange : c.green;

  const rows = [
    { label: 'Statistical index', val: data?.riskModel ? `${data.riskModel.index} / 100 (${data.riskModel.level})` : 'Unavailable', color: levelColor },
    { label: 'Temperature', val: data?.weather ? `${data.weather.temperatureC.toFixed(1)} C` : 'Unavailable' },
    { label: 'Wind / gusts', val: data?.weather ? `${Math.round(data.weather.windKmh)} / ${Math.round(data.weather.gustsKmh)} km/h` : 'Unavailable' },
    { label: 'Soil saturation (API)', val: data?.hydrology ? `${data.hydrology.antecedentPrecipIndexMm} mm` : 'Unavailable' },
    { label: 'River discharge (GloFAS)', val: data?.hydrology ? `${data.hydrology.riverDischargeM3s.toFixed(2)} m3/s (${data.hydrology.riverRatio}x)` : 'Unavailable' },
    { label: 'USGS quakes (24h, 600 km)', val: data?.earthquakes ? `${data.earthquakes.length}` : 'Unavailable' },
  ];

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={[styles.root, { backgroundColor: c.bg }]} edges={['top', 'bottom']}>
        <View style={[styles.header, { borderBottomColor: c.separator, backgroundColor: c.surface }]}>
          <Text style={[TYPE.headline, { color: c.label }]}>{t.actions.sensors}</Text>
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
          {data?.hydrology?.dischargeForecast7d && data.hydrology.dischargeForecast7d.length >= 2 && (
            <View style={[styles.infoBox, { backgroundColor: c.surface }]}>
              <Text style={[styles.label, { color: c.labelSecondary }]}>
                7-day river discharge (m3/s, GloFAS)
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
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 52,
    paddingHorizontal: SPACE.lg,
  },
  val: { fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
  infoBox: { borderRadius: RADIUS.group, padding: SPACE.lg, gap: 4 },
  label: { fontSize: 11.5, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
});
