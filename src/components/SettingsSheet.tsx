import React, { useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, Globe, HelpCircle, LocateFixed, RotateCcw, User } from 'lucide-react-native';
import { Language } from '../lib/types';
import { COPY } from '../lib/i18n';
import { REGION_PRESETS, RegionPreset } from '../data/presets';
import { detectGpsRegion } from '../lib/geo';
import { AppearancePref, RADIUS, SPACE, TYPE, usePalette, useThemePref } from '../lib/theme';
import { ScalePressable } from './ScalePressable';
import type { MobileAuthUser } from './AuthSheet';

interface SettingsSheetProps {
  visible: boolean;
  onClose: () => void;
  language: Language;
  onLanguageChange: (l: Language) => void;
  regionId: string;
  customRegion?: RegionPreset | null;
  onRegionChange: (id: string) => void;
  onGpsRegionDetected?: (region: RegionPreset) => void;
  onShowWelcome: () => void;
  onShowTutorial?: () => void;
  authUser?: MobileAuthUser | null;
  onOpenAuth?: () => void;
}

export const SettingsSheet: React.FC<SettingsSheetProps> = ({
  visible,
  onClose,
  language,
  onLanguageChange,
  regionId,
  customRegion,
  onRegionChange,
  onGpsRegionDetected,
  onShowWelcome,
  onShowTutorial,
  authUser,
  onOpenAuth,
}) => {
  const c = usePalette();
  const { preference, setPreference } = useThemePref();
  const [locating, setLocating] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const t = COPY[language].settings;
  const doneLabel = COPY[language].actions.done;

  const handleDetectGps = async () => {
    setGpsError('');
    setLocating(true);
    const res = await detectGpsRegion();
    setLocating(false);
    if (res.ok) {
      onGpsRegionDetected?.(res.region);
    } else {
      setGpsError(res.error);
    }
  };

  const appearances: { id: AppearancePref; label: string }[] = [
    { id: 'system', label: t.system },
    { id: 'light', label: t.light },
    { id: 'dark', label: t.dark },
  ];

  const langs: { code: Language; label: string }[] = [
    { code: 'en', label: 'English' },
    { code: 'hi', label: 'हिन्दी' },
    { code: 'de', label: 'Deutsch' },
  ];

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={[styles.root, { backgroundColor: c.bg }]} edges={['top', 'bottom']}>
        <View style={[styles.header, { borderBottomColor: c.separator }]}>
          <Text style={[TYPE.headline, { color: c.label }]}>{t.title}</Text>
          <ScalePressable onPress={onClose} style={styles.doneBtn}>
            <Text style={[TYPE.headline, { color: c.blue }]}>{doneLabel}</Text>
          </ScalePressable>
        </View>

        <ScrollView contentContainerStyle={styles.body}>
          <Text style={[styles.groupLabel, { color: c.labelSecondary }]}>Account</Text>
          <View style={[styles.group, { backgroundColor: c.surface }]}>
            <ScalePressable
              onPress={() => {
                onClose();
                onOpenAuth?.();
              }}
              style={styles.row}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <User size={17} color={authUser ? c.green : c.blue} strokeWidth={2} />
                <View>
                  <Text style={[TYPE.body, { color: c.label, fontWeight: '600' }]}>
                    {authUser ? authUser.displayName : 'Sign in or create account'}
                  </Text>
                  <Text style={[TYPE.caption, { color: c.labelSecondary }]}>
                    {authUser
                      ? `${authUser.email} · Room ${authUser.familyCode}`
                      : 'Optional sync across web and mobile'}
                  </Text>
                </View>
              </View>
            </ScalePressable>
          </View>

          <Text style={[styles.groupLabel, { color: c.labelSecondary }]}>{t.appearance}</Text>
          <View style={[styles.group, { backgroundColor: c.surface }]}>
            {appearances.map((a, idx) => (
              <ScalePressable
                key={a.id}
                onPress={() => setPreference(a.id)}
                style={[
                  styles.row,
                  idx < appearances.length - 1 && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: c.separator,
                  },
                ]}
              >
                <Text style={[TYPE.body, { color: c.label }]}>{a.label}</Text>
                {preference === a.id && <Check size={18} color={c.blue} strokeWidth={2.5} />}
              </ScalePressable>
            ))}
          </View>

          <Text style={[styles.groupLabel, { color: c.labelSecondary }]}>Region & Alert Feed</Text>
          <View style={[styles.group, { backgroundColor: c.surface }]}>
            <ScalePressable
              onPress={handleDetectGps}
              style={[
                styles.row,
                { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.separator },
              ]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                {locating ? (
                  <ActivityIndicator size="small" color={c.blue} />
                ) : (
                  <LocateFixed size={16} color={c.blue} strokeWidth={2.2} />
                )}
                <View>
                  <Text style={[TYPE.body, { color: c.blue, fontWeight: '600' }]}>
                    {locating ? 'Detecting location...' : 'Use my GPS location'}
                  </Text>
                  <Text style={[TYPE.caption, { color: c.labelSecondary }]}>
                    {customRegion && regionId === 'gps-current'
                      ? `${customRegion.shortName} · ${customRegion.primaryEmergency}`
                      : 'Auto-picks country alert feed & emergency number'}
                  </Text>
                </View>
              </View>
              {regionId === 'gps-current' && <Check size={18} color={c.blue} strokeWidth={2.5} />}
            </ScalePressable>
            {REGION_PRESETS.map((r, idx) => (
              <ScalePressable
                key={r.id}
                onPress={() => onRegionChange(r.id)}
                style={[
                  styles.row,
                  idx < REGION_PRESETS.length - 1 && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: c.separator,
                  },
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Globe size={16} color={regionId === r.id ? c.blue : c.labelSecondary} strokeWidth={2} />
                  <View>
                    <Text style={[TYPE.body, { color: c.label }]}>{r.name}</Text>
                    <Text style={[TYPE.caption, { color: c.labelSecondary }]}>
                      {r.sourceLabel} · {r.primaryEmergency}
                    </Text>
                  </View>
                </View>
                {regionId === r.id && <Check size={18} color={c.blue} strokeWidth={2.5} />}
              </ScalePressable>
            ))}
          </View>
          {Boolean(gpsError) && (
            <Text style={[TYPE.caption, { color: c.red, paddingHorizontal: 12, marginTop: 2 }]}>
              {gpsError}
            </Text>
          )}

          <Text style={[styles.groupLabel, { color: c.labelSecondary }]}>{t.language}</Text>
          <View style={[styles.group, { backgroundColor: c.surface }]}>
            {langs.map((l, idx) => (
              <ScalePressable
                key={l.code}
                onPress={() => onLanguageChange(l.code)}
                style={[
                  styles.row,
                  idx < langs.length - 1 && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: c.separator,
                  },
                ]}
              >
                <Text style={[TYPE.body, { color: c.label }]}>{l.label}</Text>
                {language === l.code && <Check size={18} color={c.blue} strokeWidth={2.5} />}
              </ScalePressable>
            ))}
          </View>

          <View style={[styles.group, { backgroundColor: c.surface, marginTop: SPACE.md }]}>
            <ScalePressable
              onPress={() => {
                onClose();
                onShowTutorial?.();
              }}
              style={[
                styles.row,
                { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.separator },
              ]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <HelpCircle size={17} color={c.blue} strokeWidth={2} />
                <Text style={[TYPE.body, { color: c.blue }]}>Quick animated tour</Text>
              </View>
            </ScalePressable>
            <ScalePressable
              onPress={() => {
                onClose();
                onShowWelcome();
              }}
              style={styles.row}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <RotateCcw size={17} color={c.blue} strokeWidth={2} />
                <Text style={[TYPE.body, { color: c.blue }]}>{t.showWelcome}</Text>
              </View>
            </ScalePressable>
          </View>

          <View style={styles.footerInfo}>
            <Text style={[TYPE.footnote, { color: c.labelSecondary, lineHeight: 19 }]}>{t.dataSource}</Text>
            <Text style={[TYPE.footnote, { color: c.labelSecondary, lineHeight: 19, marginTop: 8 }]}>{t.safetyRule}</Text>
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
  body: { padding: SPACE.xl, gap: SPACE.sm, paddingBottom: 40 },
  groupLabel: {
    fontSize: 12.5,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    paddingHorizontal: 12,
    marginTop: SPACE.md,
    marginBottom: 4,
  },
  group: { borderRadius: RADIUS.group, overflow: 'hidden' },
  row: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACE.lg,
  },
  footerInfo: { paddingHorizontal: 12, marginTop: SPACE.xl },
});
