import React, { useEffect, useMemo, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Speech from 'expo-speech';
import { Check, Phone, ShieldCheck, Square, Volume2, ArrowRight } from 'lucide-react-native';
import { AlertMode, Language, LiveDwdAlert } from '../lib/types';
import { THEME } from '../lib/theme';
import { getLocalizedPlan, PADERBORN, TEST_SIMULATIONS } from '../data/presets';
import { ScalePressable } from './ScalePressable';
import { CountdownRing } from './CountdownRing';

interface AlertScreenProps {
  language: Language;
  mode: AlertMode;
  onModeChange: (m: AlertMode) => void;
  liveAlerts: LiveDwdAlert[];
  liveSource: string;
  onOpenMap: () => void;
}

const MODE_OPTIONS: { id: AlertMode; label: string; dot: string }[] = [
  { id: 'live', label: 'Live DWD', dot: THEME.ready },
  { id: 'flood-test', label: 'Flood TEST', dot: THEME.urgent },
  { id: 'tsunami-test', label: 'Tsunami TEST', dot: THEME.urgent },
  { id: 'heat-test', label: 'Heat TEST', dot: THEME.watch },
];

export const AlertScreen: React.FC<AlertScreenProps> = ({
  language,
  mode,
  onModeChange,
  liveAlerts,
  liveSource,
  onOpenMap,
}) => {
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [speaking, setSpeaking] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(5400);

  const activeLive = liveAlerts[0] || null;
  const isLive = mode === 'live';
  const sim = !isLive ? TEST_SIMULATIONS[mode] : null;
  const plan = useMemo(() => getLocalizedPlan(mode, language, activeLive), [mode, language, activeLive]);

  const initialSeconds = useMemo(() => {
    if (isLive && activeLive?.expires) {
      const diff = Math.max(60, Math.floor((new Date(activeLive.expires).getTime() - Date.now()) / 1000));
      return Math.min(diff, 18000);
    }
    return (sim?.minutes ?? 90) * 60;
  }, [isLive, activeLive, sim]);

  useEffect(() => {
    setSecondsLeft(initialSeconds);
    setChecked({});
  }, [mode, initialSeconds]);

  useEffect(() => {
    const id = setInterval(() => setSecondsLeft((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => () => { Speech.stop(); }, []);

  const timeFormatted = useMemo(() => {
    const h = Math.floor(secondsLeft / 3600);
    const m = Math.floor((secondsLeft % 3600) / 60);
    const s = secondsLeft % 60;
    if (h > 0) return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }, [secondsLeft]);

  const toggleVoice = () => {
    if (speaking) {
      Speech.stop();
      setSpeaking(false);
      return;
    }
    const locale = language === 'hi' ? 'hi-IN' : language === 'de' ? 'de-DE' : 'en-US';
    setSpeaking(true);
    Speech.speak(plan.spoken, {
      language: locale,
      rate: 0.94,
      onDone: () => setSpeaking(false),
      onStopped: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  };

  const accent = mode === 'heat-test' ? THEME.watch : isLive ? THEME.official : THEME.urgent;
  const accentBg = mode === 'heat-test' ? THEME.watchBg : isLive ? THEME.officialBg : THEME.urgentBg;
  const accentBorder = mode === 'heat-test' ? THEME.watchBorder : isLive ? THEME.officialBorder : THEME.urgentBorder;

  const officialRawText = isLive
    ? activeLive
      ? `${activeLive.headlineDe}\n\n${activeLive.descriptionDe}`
      : 'No active official DWD warnings for Paderborn right now. Switch to a TEST simulation pill above to preview an emergency.'
    : sim!.officialText;

  return (
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      {/* Mode Switcher */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillRow}>
        {MODE_OPTIONS.map((opt) => {
          const active = mode === opt.id;
          return (
            <ScalePressable
              key={opt.id}
              onPress={() => onModeChange(opt.id)}
              style={[
                styles.modePill,
                active && { backgroundColor: THEME.ink, borderColor: THEME.ink },
              ]}
            >
              <View style={[styles.dot, { backgroundColor: opt.dot }]} />
              <Text style={[styles.modePillText, active && { color: '#FFFFFF' }]}>{opt.label}</Text>
            </ScalePressable>
          );
        })}
      </ScrollView>

      {/* Hero Bento Card */}
      <View style={[styles.card, { borderColor: accentBorder, backgroundColor: THEME.surface }]}>
        <View style={styles.badgeRow}>
          <View style={[styles.tag, { backgroundColor: isLive ? THEME.readyBg : THEME.ink }]}>
            <Text style={[styles.tagText, { color: isLive ? THEME.ready : '#FFFFFF' }]}>
              {isLive ? 'LIVE OFFICIAL FEED' : 'TEST SIMULATION'}
            </Text>
          </View>
          <View style={[styles.tag, { backgroundColor: accentBg, borderColor: accentBorder, borderWidth: 1 }]}>
            <Text style={[styles.tagText, { color: accent }]}>
              {isLive ? liveSource : sim!.source}
            </Text>
          </View>
        </View>

        <Text style={styles.headline}>{plan.headline}</Text>
        <Text style={styles.summary}>{plan.summary}</Text>

        <CountdownRing
          label={isLive ? 'Official Window' : 'Action Window'}
          timeText={timeFormatted}
          progress={secondsLeft / Math.max(1, initialSeconds)}
          color={accent}
        />

        <View style={styles.actionRow}>
          <ScalePressable onPress={toggleVoice} style={styles.primaryBtn}>
            {speaking ? <Square size={16} color="#FFF" fill="#FFF" /> : <Volume2 size={16} color="#FFF" />}
            <Text style={styles.primaryBtnText}>
              {speaking ? 'Stop Voice' : language === 'hi' ? 'हिन्दी में सुनें' : language === 'de' ? 'Anhören' : 'Listen Now'}
            </Text>
          </ScalePressable>

          <ScalePressable onPress={onOpenMap} style={styles.secondaryBtn}>
            <Text style={styles.secondaryBtnText}>Safe Map</Text>
            <ArrowRight size={15} color={THEME.ink} />
          </ScalePressable>
        </View>
      </View>

      {/* Personalized Checklist */}
      <View style={styles.card}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>ClearAlert Action Steps</Text>
          <Text style={styles.monoMeta}>
            {plan.steps.filter((s) => checked[s.id]).length}/{plan.steps.length} done
          </Text>
        </View>

        {plan.steps.map((step, i) => {
          const isDone = Boolean(checked[step.id]);
          const pColor = step.priority === 'now' ? THEME.urgent : step.priority === 'soon' ? THEME.watch : THEME.ready;
          const pBg = step.priority === 'now' ? THEME.urgentBg : step.priority === 'soon' ? THEME.watchBg : THEME.readyBg;

          return (
            <ScalePressable
              key={step.id}
              onPress={() => setChecked((prev) => ({ ...prev, [step.id]: !prev[step.id] }))}
              style={[styles.stepRow, isDone && { opacity: 0.6, backgroundColor: THEME.subtle }]}
            >
              <View style={[styles.stepCircle, isDone && { backgroundColor: THEME.ready, borderColor: THEME.ready }]}>
                {isDone ? (
                  <Check size={13} color="#FFFFFF" strokeWidth={3} />
                ) : (
                  <Text style={styles.stepNum}>{i + 1}</Text>
                )}
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.stepTitleLine}>
                  <Text style={[styles.stepTitle, isDone && { textDecorationLine: 'line-through' }]}>
                    {step.title}
                  </Text>
                  <View style={[styles.priorityBadge, { backgroundColor: pBg }]}>
                    <Text style={[styles.priorityText, { color: pColor }]}>{step.priority}</Text>
                  </View>
                </View>
                <Text style={styles.stepDetail}>{step.detail}</Text>
                <Text style={styles.forWho}>{step.forWho}</Text>
              </View>
            </ScalePressable>
          );
        })}
      </View>

      {/* Official Verbatim Box */}
      <View style={[styles.card, { borderLeftWidth: 4, borderLeftColor: THEME.official }]}>
        <View style={styles.sectionHeader}>
          <View style={styles.inlineIcon}>
            <ShieldCheck size={16} color={THEME.official} />
            <Text style={styles.sectionTitle}>Official Alert (Verbatim)</Text>
          </View>
        </View>
        <View style={styles.rawBox}>
          <Text style={styles.rawText}>{officialRawText}</Text>
        </View>
      </View>

      {/* Verified Emergency Numbers */}
      <View style={styles.card}>
        <View style={styles.inlineIcon}>
          <Phone size={16} color={THEME.urgent} />
          <Text style={styles.sectionTitle}>Verified Emergency Numbers</Text>
        </View>
        <View style={{ marginTop: 10, gap: 8 }}>
          {PADERBORN.emergencyNumbers.map((em) => (
            <ScalePressable
              key={em.number}
              onPress={() => Linking.openURL(`tel:${em.number}`)}
              style={styles.phoneRow}
            >
              <View>
                <Text style={styles.phoneLabel}>{em.label}</Text>
                <Text style={styles.phoneNote}>{em.note}</Text>
              </View>
              <Text style={styles.phoneNumber}>{em.number}</Text>
            </ScalePressable>
          ))}
        </View>
      </View>

      <Text style={styles.safetyFooter}>
        Safety rule: ClearAlert never predicts disasters or invents warnings. It only translates official alerts and displays verified numbers.
      </Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll: { padding: 16, gap: 14, paddingBottom: 32 },
  pillRow: { gap: 8, paddingBottom: 2 },
  modePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: THEME.radiusPill,
    backgroundColor: THEME.surface,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
  modePillText: { fontSize: 12, fontWeight: '600', color: THEME.inkSecondary },
  card: {
    backgroundColor: THEME.surface,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: THEME.radiusCard,
    padding: 18,
    gap: 12,
  },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: { borderRadius: THEME.radiusPill, paddingHorizontal: 10, paddingVertical: 4 },
  tagText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.4 },
  headline: { fontSize: 23, fontWeight: '800', color: THEME.ink, lineHeight: 29, letterSpacing: -0.5 },
  summary: { fontSize: 14, color: THEME.inkSecondary, lineHeight: 20 },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 2 },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: THEME.ink,
    borderRadius: THEME.radiusInner,
    paddingVertical: 13,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: THEME.bg,
    borderWidth: 1,
    borderColor: THEME.borderStrong,
    borderRadius: THEME.radiusInner,
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  secondaryBtnText: { color: THEME.ink, fontSize: 14, fontWeight: '700' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: THEME.ink },
  monoMeta: { fontSize: 12, fontWeight: '600', color: THEME.inkMuted, fontVariant: ['tabular-nums'] },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: THEME.radiusInner,
    padding: 13,
    backgroundColor: THEME.surface,
  },
  stepCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: THEME.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepNum: { fontSize: 11, fontWeight: '700', color: THEME.inkMuted },
  stepTitleLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  stepTitle: { flex: 1, fontSize: 14, fontWeight: '700', color: THEME.ink },
  priorityBadge: { borderRadius: THEME.radiusPill, paddingHorizontal: 8, paddingVertical: 2 },
  priorityText: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase' },
  stepDetail: { fontSize: 13, color: THEME.inkSecondary, marginTop: 3, lineHeight: 18 },
  forWho: { fontSize: 11, fontWeight: '600', color: THEME.inkMuted, marginTop: 4 },
  inlineIcon: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  rawBox: {
    backgroundColor: THEME.bg,
    borderRadius: THEME.radiusInner,
    borderWidth: 1,
    borderColor: THEME.border,
    padding: 12,
  },
  rawText: { fontSize: 12.5, color: THEME.inkSecondary, lineHeight: 18 },
  phoneRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: THEME.radiusInner,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  phoneLabel: { fontSize: 13.5, fontWeight: '700', color: THEME.ink },
  phoneNote: { fontSize: 11, color: THEME.inkMuted },
  phoneNumber: { fontSize: 18, fontWeight: '800', color: THEME.urgent, fontVariant: ['tabular-nums'] },
  safetyFooter: { fontSize: 11.5, color: THEME.inkMuted, textAlign: 'center', paddingHorizontal: 8, lineHeight: 16 },
});
