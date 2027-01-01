import React from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RefreshCw, X } from 'lucide-react-native';
import { LiveHazardData } from '../lib/types';
import { COLORS, SPACE } from '../lib/theme';
import { ScalePressable } from './ScalePressable';

interface AdvancedSensorsSheetProps {
  visible: boolean;
  onClose: () => void;
  data: LiveHazardData | null;
  onRefresh: () => void;
  loading: boolean;
}

export const AdvancedSensorsSheet: React.FC<AdvancedSensorsSheetProps> = ({
  visible,
  onClose,
  data,
  onRefresh,
  loading,
}) => {
  const riskLevel = data?.riskModel?.level;
  const levelColor =
    riskLevel === 'elevated'
      ? COLORS.danger
      : riskLevel === 'moderate'
      ? COLORS.caution
      : COLORS.safe;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title} allowFontScaling>
              Advanced sensor data
            </Text>
            <Text style={styles.sub}>Statistical context only, not an official warning</Text>
          </View>
          <View style={styles.headerActions}>
            <ScalePressable onPress={onRefresh} disabled={loading} style={styles.iconBtn} accessibilityLabel="Refresh sensors">
              <RefreshCw size={18} color={COLORS.ink} strokeWidth={2} />
            </ScalePressable>
            <ScalePressable onPress={onClose} style={styles.iconBtn} accessibilityLabel="Close sensors">
              <X size={20} color={COLORS.ink} strokeWidth={2} />
            </ScalePressable>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.body}>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Statistical index</Text>
            <Text style={[styles.rowVal, { color: levelColor }]}>
              {data?.riskModel ? `${data.riskModel.index} / 100 (${data.riskModel.level})` : 'Unavailable'}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Temperature</Text>
            <Text style={styles.rowVal}>
              {data?.weather ? `${data.weather.temperatureC.toFixed(1)} C` : 'Unavailable'}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Wind / gusts</Text>
            <Text style={styles.rowVal}>
              {data?.weather ? `${Math.round(data.weather.windKmh)} / ${Math.round(data.weather.gustsKmh)} km/h` : 'Unavailable'}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Soil saturation (API)</Text>
            <Text style={styles.rowVal}>
              {data ? `${data.hydrology.antecedentPrecipIndexMm} mm` : 'Unavailable'}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>River discharge (GloFAS)</Text>
            <Text style={styles.rowVal}>
              {data ? `${data.hydrology.riverDischargeM3s.toFixed(2)} m3/s (${data.hydrology.riverRatio}x avg)` : 'Unavailable'}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>USGS quakes (24h, 600 km)</Text>
            <Text style={styles.rowVal}>
              {data ? `${data.earthquakes.length}` : 'Unavailable'}
            </Text>
          </View>

          <Text style={styles.formulaTitle}>Formulas used</Text>
          <Text style={styles.formula}>
            {data?.physicsReference.formula || 'API_d = 0.85 * API_{d-1} + P_d | NOAA Rothfusz | c = sqrt(g * h)'}
          </Text>
          <Text style={styles.note}>
            Deep-water tsunami speed reference at 4,000 m depth: {data?.physicsReference.tsunamiDeepWaterSpeedKmh ?? 713} km/h.
            These numbers summarize public feeds and never predict disasters.
          </Text>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.canvas },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACE.xl,
    paddingVertical: SPACE.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
    backgroundColor: COLORS.surface,
  },
  headerActions: { flexDirection: 'row', gap: 8 },
  title: { fontSize: 17, fontWeight: '700', color: COLORS.ink },
  sub: { fontSize: 12, color: COLORS.inkMuted, marginTop: 1 },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceMuted,
  },
  body: { paddingHorizontal: SPACE.xl, paddingVertical: SPACE.lg, paddingBottom: 40 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 54,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  rowLabel: { fontSize: 15, color: COLORS.inkSecondary },
  rowVal: { fontSize: 15, fontWeight: '700', color: COLORS.ink, fontVariant: ['tabular-nums'] },
  formulaTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: SPACE.xxl,
    marginBottom: 6,
  },
  formula: { fontSize: 13.5, fontWeight: '600', color: COLORS.ink, lineHeight: 20 },
  note: { fontSize: 13, color: COLORS.inkMuted, lineHeight: 19, marginTop: 8 },
});
