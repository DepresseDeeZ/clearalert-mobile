import React, { useState } from 'react';
import { ActivityIndicator, Image, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Camera, FileSpreadsheet, Minus, Plus, WifiOff } from 'lucide-react-native';
import { Language, SupplyItem } from '../lib/types';
import { COPY } from '../lib/i18n';
import { checkSupplyPhoto } from '../lib/api';
import { RADIUS, SPACE, TYPE, usePalette } from '../lib/theme';
import { ScalePressable } from './ScalePressable';
import { TourTarget } from '../lib/tourContext';

interface PrepareScreenProps {
  supplies: SupplyItem[];
  householdCount: number;
  language: Language;
  onUpdateQty: (id: string, delta: number) => void;
  onOpenOfflineCard: () => void;
}

export const PrepareScreen: React.FC<PrepareScreenProps> = ({
  supplies,
  householdCount,
  language,
  onUpdateQty,
  onOpenOfflineCard,
}) => {
  const c = usePalette();
  const t = COPY[language].prepare;

  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<{
    summary: string;
    detected: { name: string; estimatedQty: number; unit: string; category: string }[];
    missing: string[];
  } | null>(null);

  const haveSum = supplies.reduce((s, i) => s + Math.min(i.have, i.target), 0);
  const targetSum = Math.max(1, supplies.reduce((s, i) => s + i.target, 0));
  const pct = Math.round((haveSum / targetSum) * 100);
  const barColor = pct >= 85 ? c.green : pct >= 55 ? c.orange : c.red;

  const pickAndCheckPhoto = async () => {
    setScanError(null);
    setScanResult(null);
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.6,
      base64: true,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    setPhotoUri(asset.uri);
    if (!asset.base64) {
      setScanError('Could not read image data.');
      return;
    }

    setChecking(true);
    const resp = await checkSupplyPhoto({
      imageBase64: asset.base64,
      mimeType: asset.mimeType || 'image/jpeg',
      householdCount,
      language,
    });
    setChecking(false);

    if (!resp.ok || !resp.result) {
      setScanError(resp.error || 'Could not inspect photo right now.');
      return;
    }
    setScanResult(resp.result);
  };

  const exportCsv = async () => {
    const csv = [
      'Item,Category,Have,Target,Unit,Expires',
      ...supplies.map((s) => `${s.name},${s.category},${s.have},${s.target},${s.unit},${s.expiresAt || ''}`),
    ].join('\n');
    await Share.share({ title: 'ClearAlert supply list', message: csv });
  };

  return (
    <ScrollView
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={styles.scroll}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.card, { backgroundColor: c.surface }]}>
        <Text style={[styles.eyebrow, { color: c.labelSecondary }]}>{t.eyebrow}</Text>
        <Text style={[TYPE.largeTitle, { color: c.label, fontVariant: ['tabular-nums'] }]}>
          {pct}% {t.readySuffix}
        </Text>
        <View style={[styles.track, { backgroundColor: c.fill }]}>
          <View style={[styles.fill, { width: `${pct}%`, backgroundColor: barColor }]} />
        </View>

        <View style={styles.btnRow}>
          <ScalePressable onPress={onOpenOfflineCard} style={[styles.primaryBtn, { backgroundColor: c.label }]}>
            <WifiOff size={16} color={c.bg} strokeWidth={2.1} />
            <Text style={[styles.btnText, { color: c.bg }]}>{t.offlineCard}</Text>
          </ScalePressable>
          <ScalePressable onPress={exportCsv} style={[styles.secondaryBtn, { backgroundColor: c.blueBg }]}>
            <FileSpreadsheet size={16} color={c.blue} strokeWidth={2.1} />
            <Text style={[styles.btnText, { color: c.blue }]}>{t.exportCsv}</Text>
          </ScalePressable>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionLabel, { color: c.labelSecondary }]}>{t.photoTitle}</Text>
        <View style={[styles.card, { backgroundColor: c.surface }]}>
          <Text style={[TYPE.subheadline, { color: c.labelSecondary, lineHeight: 21 }]}>
            {t.photoSub} {householdCount}.
          </Text>
          <TourTarget id="prepare-photo-btn">
            <ScalePressable
              onPress={pickAndCheckPhoto}
              disabled={checking}
              style={[styles.secondaryBtn, { backgroundColor: c.fill, minHeight: 48 }]}
            >
              {checking ? (
                <ActivityIndicator color={c.label} size="small" />
              ) : (
                <Camera size={18} color={c.label} strokeWidth={2} />
              )}
              <Text style={[styles.btnText, { color: c.label }]}>
                {checking ? t.checkingPhoto : t.choosePhoto}
              </Text>
            </ScalePressable>
          </TourTarget>

          {photoUri && <Image source={{ uri: photoUri }} style={styles.preview} />}

          {scanError && (
            <View style={[styles.notice, { backgroundColor: c.orangeBg }]}>
              <Text style={[TYPE.footnote, { color: c.orange, lineHeight: 19 }]}>{scanError}</Text>
            </View>
          )}

          {scanResult && (
            <View style={{ gap: 6 }}>
              <Text style={[TYPE.subheadline, { color: c.label }]}>{scanResult.summary}</Text>
              {scanResult.missing.length > 0 && (
                <Text style={[styles.eyebrow, { color: c.orange, marginTop: 4 }]}>{t.seemsMissing}</Text>
              )}
              {scanResult.missing.map((m, i) => (
                <Text key={i} style={[TYPE.footnote, { color: c.orange }]}>
                  {m}
                </Text>
              ))}
            </View>
          )}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionLabel, { color: c.labelSecondary }]}>{t.supplyList}</Text>
        <View style={[styles.group, { backgroundColor: c.surface }]}>
          {supplies.map((item, idx) => {
            const need = Math.max(0, item.target - item.have);
            const unit =
              need === 1 && item.unit.endsWith('s') && item.unit.length > 1
                ? item.unit.slice(0, -1)
                : item.unit;
            return (
              <View
                key={item.id}
                style={[
                  styles.itemRow,
                  idx < supplies.length - 1 && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: c.separator,
                  },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[TYPE.headline, { fontSize: 15.5, color: c.label }]} allowFontScaling>
                    {item.name}
                  </Text>
                  <Text style={[TYPE.caption, { color: need === 0 ? c.green : c.orange, marginTop: 2 }]}>
                    {need === 0 ? t.ready : `${t.short} ${need} ${unit}`}
                    {item.expiresAt ? `, ${t.expires} ${item.expiresAt}` : ''}
                  </Text>
                </View>

                <View style={styles.controls}>
                  <ScalePressable
                    onPress={() => onUpdateQty(item.id, -1)}
                    style={[styles.qtyBtn, { backgroundColor: c.fill }]}
                    accessibilityLabel={`Remove one ${item.name}`}
                  >
                    <Minus size={15} color={c.label} strokeWidth={2.2} />
                  </ScalePressable>
                  <Text style={[styles.qtyVal, { color: c.label }]}>
                    {item.have}/{item.target}
                  </Text>
                  <ScalePressable
                    onPress={() => onUpdateQty(item.id, 1)}
                    style={[styles.qtyBtn, { backgroundColor: c.fill }]}
                    accessibilityLabel={`Add one ${item.name}`}
                  >
                    <Plus size={15} color={c.label} strokeWidth={2.2} />
                  </ScalePressable>
                </View>
              </View>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: SPACE.lg, paddingTop: SPACE.sm, paddingBottom: 120, gap: SPACE.xl },
  card: { borderRadius: RADIUS.group, padding: SPACE.xl, gap: SPACE.md },
  eyebrow: { fontSize: 11.5, fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase' },
  track: { height: 7, borderRadius: 4, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4 },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  primaryBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: RADIUS.button,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: RADIUS.button,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnText: { fontSize: 14.5, fontWeight: '600' },
  section: { gap: 8 },
  sectionLabel: {
    fontSize: 12.5,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    paddingHorizontal: 12,
  },
  preview: { width: '100%', height: 150, borderRadius: 12 },
  notice: { borderRadius: 12, padding: SPACE.md },
  group: { borderRadius: RADIUS.group, overflow: 'hidden' },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 62,
    paddingHorizontal: SPACE.lg,
    paddingVertical: 12,
  },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  qtyBtn: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  qtyVal: { width: 42, textAlign: 'center', fontSize: 13.5, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
