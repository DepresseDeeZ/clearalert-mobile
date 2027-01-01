import React, { useMemo, useState } from 'react';
import { Linking, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  Activity,
  AlertTriangle,
  Check,
  MapPin,
  Mic,
  Phone,
  ShieldCheck,
  WifiOff,
} from 'lucide-react-native';
import { AlertMode, CachedAlertSnapshot, Language, LiveDwdAlert } from '../lib/types';
import { getLocalizedPlan, PADERBORN, TEST_SIMULATIONS } from '../data/presets';
import { COLORS, lineHeightFor, RADIUS, SPACE } from '../lib/theme';
import { ScalePressable } from './ScalePressable';
import { ActionCountdown } from './ActionCountdown';

interface NowScreenProps {
  language: Language;
  mode: AlertMode;
  onModeChange: (m: AlertMode) => void;
  alertSnapshot: CachedAlertSnapshot;
  offline: boolean;
  refreshing: boolean;
  onRefresh: () => void;
  onOpenOfficial: (summary: string, rawText: string, title: string, source: string, isTest: boolean) => void;
  onOpenMap: () => void;
  onOpenAsk: (title: string, rawText: string) => void;
  onOpenSensors: () => void;
}

const MODES: { id: AlertMode; label: string }[] = [
  { id: 'live', label: 'Live' },
  { id: 'flood-test', label: 'Flood test' },
  { id: 'tsunami-test', label: 'Tsunami test' },
  { id: 'heat-test', label: 'Heat test' },
];

export const NowScreen: React.FC<NowScreenProps> = ({
  language,
  mode,
  onModeChange,
  alertSnapshot,
  offline,
  refreshing,
  onRefresh,
  onOpenOfficial,
  onOpenMap,
  onOpenAsk,
  onOpenSensors,
}) => {
  const [doneIds, setDoneIds] = useState<Record<string, boolean>>({});

  const liveAlert: LiveDwdAlert | null = alertSnapshot.alerts[0] || null;
  const isLive = mode === 'live';
  const sim = !isLive ? TEST_SIMULATIONS[mode] : null;
  const plan = useMemo(() => getLocalizedPlan(mode, language, liveAlert), [mode, language, liveAlert]);

  const riskColor = !isLive
    ? mode === 'heat-test'
      ? COLORS.caution
      : COLORS.danger
    : liveAlert
    ? COLORS.caution
    : COLORS.safe;

  const riskLabel = !isLive
    ? 'TEST SIMULATION'
    : liveAlert
    ? `Official DWD: ${liveAlert.eventEn}`
    : 'All clear';

  const officialTitle = isLive ? liveAlert?.headlineEn || 'Paderborn status' : sim!.title;
  const officialRaw = isLive
    ? liveAlert
      ? `${liveAlert.headlineDe}\n\n${liveAlert.descriptionDe}`
      : 'No active official warnings for Paderborn right now.'
    : sim!.officialText;
  const officialSource = isLive ? alertSnapshot.source : sim!.source;

  const targetMs = useMemo(() => {
    if (isLive && liveAlert?.expires) {
      return new Date(liveAlert.expires).getTime();
    }
    if (sim) return Date.now() + sim.minutes * 60 * 1000;
    return 0;
  }, [isLive, liveAlert?.expires, sim?.minutes, mode]);

  const toggleDone = (id: string) => {
    setDoneIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <View style={styles.root}>
      {offline && (
        <View style={styles.offlineBar}>
          <WifiOff size={14} color={COLORS.caution} strokeWidth={2} />
          <Text style={styles.offlineText}>
            Offline. Showing saved data
            {alertSnapshot.fetchedAt
              ? ` from ${new Date(alertSnapshot.fetchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
              : ''}
            .
          </Text>
          <ScalePressable onPress={onRefresh} style={styles.retryInline}>
            <Text style={styles.retryText}>Retry</Text>
          </ScalePressable>
        </View>
      )}

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.ink} />}
      >
        {/* Minimal mode switcher */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.modeRow}>
          {MODES.map((m) => {
            const active = mode === m.id;
            return (
              <ScalePressable
                key={m.id}
                onPress={() => {
                  setDoneIds({});
                  onModeChange(m.id);
                }}
                style={[styles.modeChip, active && styles.modeChipActive]}
              >
                <Text style={[styles.modeChipText, active && styles.modeChipTextActive]}>{m.label}</Text>
              </ScalePressable>
            );
          })}
        </ScrollView>

        {/* Hero Editorial Block (Direction A: no box soup, single strong left accent) */}
        <View style={[styles.hero, { borderLeftColor: riskColor }]}>
          <View style={styles.statusLine}>
            {!isLive || liveAlert ? (
              <AlertTriangle size={15} color={riskColor} strokeWidth={2.2} />
            ) : (
              <ShieldCheck size={15} color={riskColor} strokeWidth={2.2} />
            )}
            <Text style={[styles.riskLabel, { color: riskColor }]} allowFontScaling>
              {riskLabel}
            </Text>
          </View>

          <Text
            style={[styles.headline, { lineHeight: lineHeightFor(30, language) }]}
            allowFontScaling
          >
            {plan.headline}
          </Text>

          {targetMs > Date.now() && (
            <ActionCountdown targetMs={targetMs} label="in current window" color={riskColor} />
          )}

          <View style={styles.quickLinks}>
            <ScalePressable
              onPress={() => onOpenOfficial(plan.summary, officialRaw, officialTitle, officialSource, !isLive)}
              style={styles.linkBtn}
            >
              <ShieldCheck size={15} color={COLORS.official} strokeWidth={2} />
              <Text style={styles.linkText}>Official text</Text>
            </ScalePressable>

            <ScalePressable onPress={onOpenMap} style={styles.linkBtn}>
              <MapPin size={15} color={COLORS.official} strokeWidth={2} />
              <Text style={styles.linkText}>Open map</Text>
            </ScalePressable>

            <ScalePressable onPress={onOpenSensors} style={styles.linkBtn}>
              <Activity size={15} color={COLORS.inkSecondary} strokeWidth={2} />
              <Text style={[styles.linkText, { color: COLORS.inkSecondary }]}>Sensors</Text>
            </ScalePressable>
          </View>
        </View>

        {/* What to do next (hairline rows, zero cards inside cards) */}
        <View style={styles.stepsSection}>
          <Text style={styles.sectionTitle} allowFontScaling>
            What to do next
          </Text>

          {plan.steps.map((step, index) => {
            const done = Boolean(doneIds[step.id]);
            return (
              <ScalePressable
                key={step.id}
                onPress={() => toggleDone(step.id)}
                style={styles.stepRow}
              >
                <View style={[styles.circle, done && styles.circleDone]}>
                  {done ? (
                    <Check size={14} color="#FFFFFF" strokeWidth={2.5} />
                  ) : (
                    <Text style={styles.circleNum}>{index + 1}</Text>
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.stepTitle,
                      { lineHeight: lineHeightFor(16, language) },
                      done && styles.stepTitleDone,
                    ]}
                    allowFontScaling
                  >
                    {step.title}
                  </Text>
                  <Text
                    style={[styles.stepDetail, { lineHeight: lineHeightFor(14, language) }]}
                    allowFontScaling
                  >
                    {step.detail}
                  </Text>
                </View>
              </ScalePressable>
            );
          })}
        </View>

        <Text style={styles.footerNote} allowFontScaling>
          {PADERBORN.name}. Official warnings only. Verified emergency numbers: 112, 110, 116117.
        </Text>
      </ScrollView>

      {/* Fixed two-button emergency action bar above tabs */}
      <View style={styles.bottomActions}>
        <ScalePressable
          onPress={() => Linking.openURL('tel:112')}
          style={styles.callBtn}
          accessibilityLabel="Call emergency number 112"
        >
          <Phone size={18} color="#FFFFFF" strokeWidth={2.2} />
          <Text style={styles.callText}>Call 112</Text>
        </ScalePressable>

        <ScalePressable
          onPress={() => onOpenAsk(officialTitle, officialRaw)}
          style={styles.askBtn}
          accessibilityLabel="Ask a question about this alert"
        >
          <Mic size={18} color={COLORS.ink} strokeWidth={2.2} />
          <Text style={styles.askText}>Ask by voice</Text>
        </ScalePressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.canvas },
  offlineBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.cautionBg,
    paddingHorizontal: SPACE.xl,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  offlineText: { flex: 1, fontSize: 12.5, color: COLORS.caution, fontWeight: '600' },
  retryInline: { paddingHorizontal: 8, paddingVertical: 4 },
  retryText: { fontSize: 12.5, fontWeight: '700', color: COLORS.ink },
  scroll: { paddingHorizontal: SPACE.xl, paddingTop: SPACE.md, paddingBottom: 110 },
  modeRow: { gap: 8, paddingBottom: SPACE.xl },
  modeChip: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceMuted,
    justifyContent: 'center',
  },
  modeChipActive: { backgroundColor: COLORS.ink },
  modeChipText: { fontSize: 13, fontWeight: '600', color: COLORS.inkSecondary },
  modeChipTextActive: { color: '#FFFFFF' },
  hero: {
    borderLeftWidth: 4,
    paddingLeft: SPACE.lg,
    gap: SPACE.md,
    paddingVertical: 2,
  },
  statusLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  riskLabel: { fontSize: 12.5, fontWeight: '700', letterSpacing: 0.3, textTransform: 'uppercase' },
  headline: { fontSize: 30, fontWeight: '800', color: COLORS.ink, letterSpacing: -0.7 },
  quickLinks: { flexDirection: 'row', flexWrap: 'wrap', gap: 18, paddingTop: 4 },
  linkBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 38 },
  linkText: { fontSize: 14, fontWeight: '600', color: COLORS.official },
  stepsSection: { marginTop: SPACE.xxxl },
  sectionTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.inkMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: SPACE.sm,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
    minHeight: 56,
  },
  circle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  circleDone: { backgroundColor: COLORS.safe, borderColor: COLORS.safe },
  circleNum: { fontSize: 12, fontWeight: '700', color: COLORS.inkSecondary },
  stepTitle: { fontSize: 16, fontWeight: '700', color: COLORS.ink },
  stepTitleDone: { color: COLORS.inkMuted, textDecorationLine: 'line-through' },
  stepDetail: { fontSize: 14, color: COLORS.inkSecondary, marginTop: 3 },
  footerNote: { fontSize: 12, color: COLORS.inkMuted, marginTop: SPACE.xxl, lineHeight: 18 },
  bottomActions: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: SPACE.xl,
    paddingVertical: SPACE.md,
    backgroundColor: COLORS.canvas,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  callBtn: {
    flex: 1,
    minHeight: 50,
    borderRadius: RADIUS.button,
    backgroundColor: COLORS.danger,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  callText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  askBtn: {
    flex: 1,
    minHeight: 50,
    borderRadius: RADIUS.button,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  askText: { fontSize: 15, fontWeight: '700', color: COLORS.ink },
});
