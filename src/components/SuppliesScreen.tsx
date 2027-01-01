import React, { useState } from 'react';
import { Image, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Camera, CheckCircle2, Minus, Plus, Share2, Sparkles } from 'lucide-react-native';
import { SupplyItem } from '../lib/types';
import { THEME } from '../lib/theme';
import { ScalePressable } from './ScalePressable';

interface SuppliesScreenProps {
  supplies: SupplyItem[];
  onUpdateQty: (id: string, delta: number) => void;
}

export const SuppliesScreen: React.FC<SuppliesScreenProps> = ({ supplies, onUpdateQty }) => {
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [scanDone, setScanDone] = useState(false);

  const haveSum = supplies.reduce((s, i) => s + Math.min(i.have, i.target), 0);
  const targetSum = Math.max(1, supplies.reduce((s, i) => s + i.target, 0));
  const pct = Math.round((haveSum / targetSum) * 100);

  const pickPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
    });
    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
      setScanDone(true);
    }
  };

  const shareCsv = async () => {
    const lines = [
      'Item,Category,Have,Target,Unit,Expires',
      ...supplies.map((s) => `${s.name},${s.category},${s.have},${s.target},${s.unit},${s.expiresAt || ''}`),
    ].join('\n');
    await Share.share({
      title: 'ClearAlert 72h Reserve CSV',
      message: lines,
    });
  };

  return (
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      {/* Readiness Card */}
      <View style={styles.card}>
        <View style={styles.topRow}>
          <View>
            <Text style={styles.eyebrow}>72-HOUR RESERVE</Text>
            <Text style={styles.pctText}>{pct}% Ready</Text>
          </View>
          <ScalePressable onPress={shareCsv} style={styles.exportBtn}>
            <Share2 size={14} color="#FFFFFF" />
            <Text style={styles.exportText}>Export CSV</Text>
          </ScalePressable>
        </View>
        <View style={styles.barBg}>
          <View
            style={[
              styles.barFill,
              {
                width: `${pct}%`,
                backgroundColor: pct >= 85 ? THEME.ready : pct >= 55 ? THEME.watch : THEME.urgent,
              },
            ]}
          />
        </View>
        <Text style={styles.reminder}>
          Monthly photo check reminder: snap your pantry once every 30 days to stay ahead.
        </Text>
      </View>

      {/* Camera / Vision Audit */}
      <View style={styles.card}>
        <View style={styles.topRow}>
          <Text style={styles.sectionTitle}>Monthly Photo Stock Audit</Text>
          <View style={styles.visionPill}>
            <Sparkles size={11} color={THEME.official} />
            <Text style={styles.visionText}>Gemini Vision</Text>
          </View>
        </View>

        <ScalePressable onPress={pickPhoto} style={styles.cameraBtn}>
          <Camera size={20} color={THEME.official} />
          <Text style={styles.cameraText}>Pick / Scan Pantry Photo</Text>
        </ScalePressable>

        {photoUri && <Image source={{ uri: photoUri }} style={styles.preview} />}

        {scanDone && (
          <View style={styles.scanBox}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <CheckCircle2 size={15} color={THEME.ready} />
              <Text style={styles.scanTitle}>Scan complete (connect GEMINI_API_KEY for live vision)</Text>
            </View>
            <Text style={styles.scanBody}>
              Recommended next step: add 9 L sealed drinking water and verify medicine expiry dates for Grandma.
            </Text>
          </View>
        )}
      </View>

      {/* Inventory Rows */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Household Stock Sheet</Text>
        {supplies.map((item) => {
          const need = Math.max(0, item.target - item.have);
          const unitLabel = need === 1 && item.unit.endsWith('s') && item.unit.length > 1 ? item.unit.slice(0, -1) : item.unit;
          return (
            <View key={item.id} style={styles.itemRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={[styles.itemStatus, { color: need === 0 ? THEME.ready : THEME.watch }]}>
                  {need === 0 ? 'Ready' : `Need ${need} ${unitLabel}`}
                  {item.expiresAt ? ` • Exp ${item.expiresAt}` : ''}
                </Text>
              </View>
              <View style={styles.qtyWrap}>
                <ScalePressable onPress={() => onUpdateQty(item.id, -1)} style={styles.qtyBtn}>
                  <Minus size={14} color={THEME.ink} />
                </ScalePressable>
                <Text style={styles.qtyText}>
                  {item.have}/{item.target}
                </Text>
                <ScalePressable onPress={() => onUpdateQty(item.id, 1)} style={styles.qtyBtn}>
                  <Plus size={14} color={THEME.ink} />
                </ScalePressable>
              </View>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll: { padding: 16, gap: 12, paddingBottom: 32 },
  card: {
    backgroundColor: THEME.surface,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: THEME.radiusCard,
    padding: 18,
    gap: 12,
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  eyebrow: { fontSize: 10.5, fontWeight: '700', letterSpacing: 0.8, color: THEME.inkMuted },
  pctText: { fontSize: 28, fontWeight: '800', color: THEME.ink, fontVariant: ['tabular-nums'] },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: THEME.ink,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 11,
  },
  exportText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  barBg: { height: 8, backgroundColor: THEME.subtle, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4 },
  reminder: { fontSize: 12, color: THEME.inkSecondary, lineHeight: 17 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: THEME.ink },
  visionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: THEME.officialBg,
    borderRadius: THEME.radiusPill,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  visionText: { fontSize: 10.5, fontWeight: '700', color: THEME.official },
  cameraBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: THEME.borderStrong,
    backgroundColor: THEME.bg,
    borderRadius: THEME.radiusInner,
    paddingVertical: 18,
  },
  cameraText: { fontSize: 14, fontWeight: '700', color: THEME.ink },
  preview: { width: '100%', height: 150, borderRadius: THEME.radiusInner },
  scanBox: {
    backgroundColor: THEME.readyBg,
    borderRadius: THEME.radiusInner,
    padding: 12,
    gap: 4,
  },
  scanTitle: { fontSize: 12, fontWeight: '700', color: THEME.ready, flex: 1 },
  scanBody: { fontSize: 12, color: THEME.inkSecondary, lineHeight: 17 },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: THEME.border,
  },
  itemName: { fontSize: 14, fontWeight: '700', color: THEME.ink },
  itemStatus: { fontSize: 11.5, fontWeight: '600', marginTop: 2 },
  qtyWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  qtyBtn: {
    width: 30,
    height: 30,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: THEME.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: THEME.bg,
  },
  qtyText: { width: 42, textAlign: 'center', fontSize: 13, fontWeight: '700', fontVariant: ['tabular-nums'], color: THEME.ink },
});
