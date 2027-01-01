import React, { useState } from 'react';
import { ActivityIndicator, Image, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Camera, FileSpreadsheet, Minus, Plus, WifiOff } from 'lucide-react-native';
import { Language, SupplyItem } from '../lib/types';
import { checkSupplyPhoto } from '../lib/api';
import { COLORS, RADIUS, SPACE } from '../lib/theme';
import { ScalePressable } from './ScalePressable';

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
      setScanError('Could not read image data. Try selecting another photo.');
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
    await Share.share({
      title: 'ClearAlert supply list (Google Sheets CSV)',
      message: csv,
    });
  };

  return (
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      <View style={styles.summaryBlock}>
        <Text style={styles.eyebrow}>72-HOUR HOUSEHOLD RESERVE</Text>
        <Text style={styles.bigPct} allowFontScaling>
          {pct}% ready
        </Text>
        <View style={styles.track}>
          <View
            style={[
              styles.fill,
              {
                width: `${pct}%`,
                backgroundColor: pct >= 85 ? COLORS.safe : pct >= 55 ? COLORS.caution : COLORS.danger,
              },
            ]}
          />
        </View>

        <View style={styles.topButtons}>
          <ScalePressable onPress={onOpenOfflineCard} style={styles.primaryBtn}>
            <WifiOff size={16} color="#FFFFFF" strokeWidth={2} />
            <Text style={styles.primaryBtnText}>Offline card</Text>
          </ScalePressable>

          <ScalePressable onPress={exportCsv} style={styles.secondaryBtn}>
            <FileSpreadsheet size={16} color={COLORS.ink} strokeWidth={2} />
            <Text style={styles.secondaryBtnText}>Export CSV</Text>
          </ScalePressable>
        </View>
      </View>

      {/* Photo check section (honest error when server or GEMINI_API_KEY is missing) */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Check supplies with a photo</Text>
        <Text style={styles.sectionSub}>
          Take or pick a photo of your pantry shelf. ClearAlert lists what it sees and what looks missing for {householdCount} people.
        </Text>

        <ScalePressable onPress={pickAndCheckPhoto} disabled={checking} style={styles.photoBtn}>
          {checking ? (
            <ActivityIndicator color={COLORS.ink} size="small" />
          ) : (
            <Camera size={18} color={COLORS.ink} strokeWidth={2} />
          )}
          <Text style={styles.photoBtnText}>{checking ? 'Checking photo...' : 'Choose photo'}</Text>
        </ScalePressable>

        {photoUri && <Image source={{ uri: photoUri }} style={styles.preview} />}

        {scanError && (
          <View style={styles.noticeErr}>
            <Text style={styles.noticeErrText}>{scanError}</Text>
          </View>
        )}

        {scanResult && (
          <View style={styles.resultBlock}>
            <Text style={styles.resultSummary}>{scanResult.summary}</Text>
            {scanResult.missing.length > 0 && (
              <>
                <Text style={styles.subLabel}>Seems missing</Text>
                {scanResult.missing.map((m, idx) => (
                  <Text key={idx} style={styles.missingLine}>
                    {m}
                  </Text>
                ))}
              </>
            )}
          </View>
        )}
      </View>

      {/* Single-axis hairline inventory list */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Supply list</Text>
        {supplies.map((item) => {
          const need = Math.max(0, item.target - item.have);
          const unit =
            need === 1 && item.unit.endsWith('s') && item.unit.length > 1
              ? item.unit.slice(0, -1)
              : item.unit;
          return (
            <View key={item.id} style={styles.itemRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemName} allowFontScaling>
                  {item.name}
                </Text>
                <Text style={[styles.itemMeta, { color: need === 0 ? COLORS.safe : COLORS.caution }]}>
                  {need === 0 ? 'Ready' : `Short ${need} ${unit}`}
                  {item.expiresAt ? `, expires ${item.expiresAt}` : ''}
                </Text>
              </View>
              <View style={styles.controls}>
                <ScalePressable
                  onPress={() => onUpdateQty(item.id, -1)}
                  style={styles.qtyBtn}
                  accessibilityLabel={`Remove one ${item.name}`}
                >
                  <Minus size={15} color={COLORS.ink} strokeWidth={2} />
                </ScalePressable>
                <Text style={styles.qtyVal}>
                  {item.have}/{item.target}
                </Text>
                <ScalePressable
                  onPress={() => onUpdateQty(item.id, 1)}
                  style={styles.qtyBtn}
                  accessibilityLabel={`Add one ${item.name}`}
                >
                  <Plus size={15} color={COLORS.ink} strokeWidth={2} />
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
  scroll: { paddingHorizontal: SPACE.xl, paddingTop: SPACE.lg, paddingBottom: 40, gap: SPACE.xxl },
  summaryBlock: { gap: SPACE.md },
  eyebrow: { fontSize: 12, fontWeight: '700', color: COLORS.inkMuted, letterSpacing: 0.7 },
  bigPct: { fontSize: 32, fontWeight: '800', color: COLORS.ink, fontVariant: ['tabular-nums'], letterSpacing: -0.7 },
  track: { height: 6, backgroundColor: COLORS.surfaceMuted, borderRadius: 3, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
  topButtons: { flexDirection: 'row', gap: 10, marginTop: 4 },
  primaryBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: RADIUS.button,
    backgroundColor: COLORS.ink,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: { fontSize: 14.5, fontWeight: '700', color: '#FFFFFF' },
  secondaryBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: RADIUS.button,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryBtnText: { fontSize: 14.5, fontWeight: '700', color: COLORS.ink },
  section: { gap: SPACE.sm, paddingTop: SPACE.lg, borderTopWidth: 1, borderTopColor: COLORS.divider },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: COLORS.ink },
  sectionSub: { fontSize: 14, color: COLORS.inkSecondary, lineHeight: 20 },
  photoBtn: {
    marginTop: 4,
    minHeight: 48,
    borderRadius: RADIUS.button,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  photoBtnText: { fontSize: 15, fontWeight: '600', color: COLORS.ink },
  preview: { width: '100%', height: 160, borderRadius: RADIUS.button, marginTop: 6 },
  noticeErr: {
    backgroundColor: COLORS.cautionBg,
    borderRadius: RADIUS.button,
    padding: SPACE.md,
    marginTop: 6,
  },
  noticeErrText: { fontSize: 13.5, color: COLORS.caution, lineHeight: 19 },
  resultBlock: {
    paddingVertical: SPACE.md,
    gap: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  resultSummary: { fontSize: 14.5, color: COLORS.ink, lineHeight: 21 },
  subLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.inkMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: 4,
  },
  missingLine: { fontSize: 14, color: COLORS.caution, lineHeight: 20 },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    minHeight: 64,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  itemName: { fontSize: 15.5, fontWeight: '700', color: COLORS.ink },
  itemMeta: { fontSize: 12.5, fontWeight: '600', marginTop: 2 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  qtyBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyVal: { width: 44, textAlign: 'center', fontSize: 13.5, fontWeight: '700', fontVariant: ['tabular-nums'], color: COLORS.ink },
});
