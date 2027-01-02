import React, { useEffect, useMemo, useState } from 'react';
import { Linking, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  Activity,
  AlertTriangle,
  Check,
  MapPin,
  Mic,
  Phone,
  ShieldCheck,
  Square,
  Volume2,
  WifiOff,
} from 'lucide-react-native';
import { AlertMode, CachedAlertSnapshot, Language, LiveDwdAlert, LiveHazardData } from '../lib/types';
import { COPY } from '../lib/i18n';
import { getLocalizedPlan, PADERBORN, RegionPreset, TEST_SIMULATIONS } from '../data/presets';
import { lineHeightFor, RADIUS, SPACE, TYPE, usePalette } from '../lib/theme';
import { prefetchGeminiVoice, speakWithGemini, stopAllVoice } from '../lib/voice';
import { ScalePressable } from './ScalePressable';
import { ActionCountdown } from './ActionCountdown';
import { TourTarget } from '../lib/tourContext';
import { ChevronRight } from 'lucide-react-native';
import { AnimatedStatusDot } from './ui/AnimatedStatusDot';
import { AnimatedWeatherIcon, weatherLabel } from './ui/AnimatedWeatherIcon';

interface NowScreenProps {
  language: Language;
  mode: AlertMode;
  onModeChange: (m: AlertMode) => void;
  alertSnapshot: CachedAlertSnapshot;
  hazards?: LiveHazardData | null;
  region?: RegionPreset;
  offline: boolean;
  refreshing: boolean;
  onRefresh: () => void;
  onOpenOfficial: (summary: string, rawText: string, title: string, source: string, isTest: boolean) => void;
  onOpenMap: () => void;
  onOpenAsk: (title: string, rawText: string) => void;
  onOpenSensors: () => void;
}

export const NowScreen: React.FC<NowScreenProps> = ({
  language,
  mode,
  onModeChange,
  alertSnapshot,
  hazards,
  region,
  offline,
  refreshing,
  onRefresh,
  onOpenOfficial,
  onOpenMap,
  onOpenAsk,
  onOpenSensors,
}) => {
  const c = usePalette();
  const t = COPY[language];
  const [doneIds, setDoneIds] = useState<Record<string, boolean>>({});
  const [speaking, setSpeaking] = useState(false);

  const liveAlert: LiveDwdAlert | null = alertSnapshot.alerts[0] || null;
  const isLive = mode === 'live';
  const sim = !isLive ? TEST_SIMULATIONS[mode] : null;
  const plan = useMemo(() => getLocalizedPlan(mode, language, liveAlert), [mode, language, liveAlert]);

  useEffect(() => {
    prefetchGeminiVoice(plan.spoken, language);
  }, [plan.spoken, language]);

  useEffect(() => () => { stopAllVoice(); }, []);

  const riskColor = !isLive
    ? mode === 'heat-test'
      ? c.orange
      : c.red
    : liveAlert
    ? c.orange
    : c.green;

  const riskBg = !isLive
    ? mode === 'heat-test'
      ? c.orangeBg
      : c.redBg
    : liveAlert
    ? c.orangeBg
    : c.greenBg;

  const sourcePrefix = /national weather service|nws/i.test(alertSnapshot.source)
    ? 'NWS OFFICIAL'
    : /dwd/i.test(alertSnapshot.source)
    ? 'DWD OFFICIAL'
    : /gdacs|usgs/i.test(alertSnapshot.source)
    ? 'GLOBAL ALERT'
    : t.status.livePrefix;

  const riskLabel = !isLive
    ? t.status.testBadge
    : liveAlert
    ? `${sourcePrefix}: ${liveAlert.eventEn}`
    : t.status.allClear;

  const officialTitle = isLive ? liveAlert?.headlineEn || t.city : sim!.title;
  const officialRaw = isLive
    ? liveAlert
      ? `${liveAlert.headlineDe}\n\n${liveAlert.descriptionDe}`
      : 'No active official warnings for Paderborn right now.'
    : sim!.officialText;
  const officialSource = isLive ? alertSnapshot.source : sim!.source;

  const targetMs = useMemo(() => {
    if (isLive && liveAlert?.expires) return new Date(liveAlert.expires).getTime();
    if (sim) return Date.now() + sim.minutes * 60 * 1000;
    return 0;
  }, [isLive, liveAlert?.expires, sim?.minutes, mode]);

  const modes: { id: AlertMode; label: string }[] = [
    { id: 'live', label: t.modes.live },
    { id: 'flood-test', label: t.modes.flood },
    { id: 'tsunami-test', label: t.modes.tsunami },
    { id: 'heat-test', label: t.modes.heat },
  ];

  const toggleSpeak = () => {
    if (speaking) {
      stopAllVoice();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    speakWithGemini(plan.spoken, language, () => setSpeaking(false));
  };

  return (
    <View style={[styles.root, { backgroundColor: c.bg }]}>
      {offline && (
        <View style={[styles.offlineBar, { backgroundColor: c.orangeBg, borderBottomColor: c.separator }]}>
          <WifiOff size={14} color={c.orange} strokeWidth={2.1} />
          <Text style={[styles.offlineText, { color: c.orange }]}>
            {t.actions.offline}
            {alertSnapshot.fetchedAt
              ? ` (${new Date(alertSnapshot.fetchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`
              : ''}
          </Text>
          <ScalePressable onPress={onRefresh} style={styles.retryBtn}>
            <Text style={[styles.retryText, { color: c.blue }]}>{t.actions.retry}</Text>
          </ScalePressable>
        </View>
      )}

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.blue} />}
      >
        {/* Segmented Apple-style mode selector */}
        <TourTarget id="now-live-btn">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.modeRow}>
            {modes.map((m) => {
              const active = mode === m.id;
              return (
                <ScalePressable
                  key={m.id}
                  onPress={() => {
                    setDoneIds({});
                    stopAllVoice();
                    setSpeaking(false);
                    onModeChange(m.id);
                  }}
                  style={[
                    styles.modeChip,
                    { backgroundColor: active ? c.label : c.surface },
                  ]}
                >
                  <Text style={[styles.modeChipText, { color: active ? c.bg : c.labelSecondary }]}>
                    {m.label}
                  </Text>
                </ScalePressable>
              );
            })}
          </ScrollView>
        </TourTarget>

        {/* Hero Status Surface */}
        <View style={[styles.hero, { backgroundColor: c.surface }]}>
          <View style={[styles.statusPill, { backgroundColor: riskBg }]}>
            <AnimatedStatusDot color={riskColor} size={7} active={!isLive || Boolean(liveAlert)} />
            <Text style={[styles.riskLabel, { color: riskColor }]} allowFontScaling>
              {riskLabel}
            </Text>
          </View>

          <Text
            style={[
              plan.headline.length > 48 ? TYPE.title2 : TYPE.title1,
              {
                color: c.label,
                lineHeight: lineHeightFor(plan.headline.length > 48 ? 22 : 28, language),
              },
            ]}
            numberOfLines={4}
            allowFontScaling
          >
            {plan.headline}
          </Text>

          {targetMs > Date.now() && (
            <ActionCountdown targetMs={targetMs} label={t.status.inWindow} color={riskColor} />
          )}

          {/* Compact utility actions */}
          <View style={[styles.utilityRow, { borderTopColor: c.separator }]}>
            <TourTarget id="now-official-btn">
              <ScalePressable
                onPress={() => onOpenOfficial(plan.summary, officialRaw, officialTitle, officialSource, !isLive)}
                style={styles.utilityBtn}
              >
                <ShieldCheck size={16} color={c.blue} strokeWidth={2} />
                <Text style={[styles.utilityText, { color: c.blue }]}>{t.actions.officialText}</Text>
              </ScalePressable>
            </TourTarget>

            <TourTarget id="now-map-btn">
              <ScalePressable onPress={onOpenMap} style={styles.utilityBtn}>
                <MapPin size={16} color={c.blue} strokeWidth={2} />
                <Text style={[styles.utilityText, { color: c.blue }]}>{t.actions.openMap}</Text>
              </ScalePressable>
            </TourTarget>

            <TourTarget id="now-listen-btn">
              <ScalePressable onPress={toggleSpeak} style={styles.utilityBtn}>
                {speaking ? (
                  <Square size={14} color={c.red} fill={c.red} />
                ) : (
                  <Volume2 size={16} color={c.labelSecondary} strokeWidth={2} />
                )}
                <Text style={[styles.utilityText, { color: speaking ? c.red : c.labelSecondary }]}>
                  {speaking ? t.actions.stop : t.actions.listen}
                </Text>
              </ScalePressable>
            </TourTarget>

            <TourTarget id="now-sensors-btn">
              <ScalePressable onPress={onOpenSensors} style={styles.utilityBtn}>
                <Activity size={16} color={c.labelSecondary} strokeWidth={2} />
                <Text style={[styles.utilityText, { color: c.labelSecondary }]}>{t.actions.sensors}</Text>
              </ScalePressable>
            </TourTarget>
          </View>
        </View>

        {/* Apple Weather-style Live Conditions Widget */}
        {hazards?.weather && (
          <ScalePressable
            onPress={onOpenSensors}
            style={[styles.weatherStrip, { backgroundColor: c.surface, gap: 12, paddingHorizontal: 16 }]}
          >
            <AnimatedWeatherIcon
              code={hazards.weather.weatherCode ?? 0}
              size={38}
              isDark={c.mode === 'dark'}
            />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                <Text style={[styles.weatherVal, { color: c.label, fontSize: 20 }]}>
                  {Math.round(hazards.weather.temperatureC)}°C
                </Text>
                <Text style={[styles.weatherLbl, { color: c.labelSecondary, fontSize: 13.5 }]}>
                  {weatherLabel(hazards.weather.weatherCode ?? 0)}
                </Text>
              </View>
              <Text style={[styles.weatherLbl, { color: c.labelTertiary, marginTop: 1 }]}>
                Gusts {Math.round(hazards.weather.gustsKmh)} km/h · River {hazards.hydrology.riverDischargeM3s.toFixed(2)} m³/s
              </Text>
            </View>
            <ChevronRight size={18} color={c.labelTertiary} strokeWidth={2} />
          </ScalePressable>
        )}

        {/* Action Steps: Apple inset grouped list */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: c.labelSecondary }]}>{t.actions.whatToDo}</Text>
          <View style={[styles.group, { backgroundColor: c.surface }]}>
            {plan.steps.map((step, index) => {
              const done = Boolean(doneIds[step.id]);
              return (
                <ScalePressable
                  key={step.id}
                  onPress={() => setDoneIds((prev) => ({ ...prev, [step.id]: !prev[step.id] }))}
                  style={[
                    styles.stepRow,
                    index < plan.steps.length - 1 && {
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: c.separator,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.circle,
                      {
                        borderColor: done ? c.green : c.separatorOpaque,
                        backgroundColor: done ? c.green : 'transparent',
                      },
                    ]}
                  >
                    {done ? (
                      <Check size={14} color="#FFFFFF" strokeWidth={2.5} />
                    ) : (
                      <Text style={[styles.circleNum, { color: c.labelSecondary }]}>{index + 1}</Text>
                    )}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        TYPE.headline,
                        {
                          fontSize: 16,
                          color: done ? c.labelTertiary : c.label,
                          textDecorationLine: done ? 'line-through' : 'none',
                          lineHeight: lineHeightFor(16, language),
                        },
                      ]}
                      allowFontScaling
                    >
                      {step.title}
                    </Text>
                    <Text
                      style={[
                        TYPE.subheadline,
                        { fontSize: 14, color: c.labelSecondary, marginTop: 2, lineHeight: lineHeightFor(14, language) },
                      ]}
                      allowFontScaling
                    >
                      {step.detail}
                    </Text>
                  </View>
                </ScalePressable>
              );
            })}
          </View>
        </View>

        <Text style={[TYPE.caption, { color: c.labelTertiary, textAlign: 'center', marginTop: SPACE.xl }]}>
          {region ? region.shortName : t.city} ({(region?.emergencyNumbers || PADERBORN.emergencyNumbers).map((e) => e.number).join(', ')})
        </Text>
      </ScrollView>

      {/* Primary Action Bar seated cleanly with bottom scrim so no text peeks behind tabs */}
      <TourTarget id="now-ask-btn">
        <View style={[styles.actionScrim, { backgroundColor: c.bg, borderTopColor: c.separator }]}>
          <View style={styles.actionBarRow}>
            <ScalePressable
              onPress={() => Linking.openURL(`tel:${region?.primaryEmergency || '112'}`)}
              style={[styles.callBtn, { backgroundColor: c.red }]}
              accessibilityLabel={`Call ${region?.primaryEmergency || '112'}`}
            >
              <Phone size={18} color="#FFFFFF" strokeWidth={2.3} />
              <Text style={styles.callText}>
                {region ? `${language === 'hi' ? 'कॉल' : language === 'de' ? 'Notruf' : 'Call'} ${region.primaryEmergency}` : t.actions.call112}
              </Text>
            </ScalePressable>

            <ScalePressable
              onPress={() => onOpenAsk(officialTitle, officialRaw)}
              style={[styles.askBtn, { backgroundColor: c.surface, borderColor: c.separatorOpaque }]}
              accessibilityLabel={t.actions.askVoice}
            >
              <Mic size={18} color={c.label} strokeWidth={2.2} />
              <Text style={[styles.askText, { color: c.label }]}>{t.actions.askVoice}</Text>
            </ScalePressable>
          </View>
        </View>
      </TourTarget>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  offlineBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: SPACE.lg,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  offlineText: { flex: 1, fontSize: 12.5, fontWeight: '600' },
  retryBtn: { paddingHorizontal: 8, paddingVertical: 4 },
  retryText: { fontSize: 13, fontWeight: '700' },
  scroll: { paddingHorizontal: SPACE.lg, paddingTop: SPACE.sm, paddingBottom: 205, gap: SPACE.lg },
  modeRow: { gap: 8, paddingVertical: 2 },
  modeChip: {
    minHeight: 34,
    paddingHorizontal: 14,
    borderRadius: RADIUS.pill,
    justifyContent: 'center',
  },
  modeChipText: { fontSize: 13, fontWeight: '600' },
  hero: {
    borderRadius: RADIUS.group,
    padding: SPACE.xl,
    gap: SPACE.md,
  },
  statusPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  riskLabel: { fontSize: 11.5, fontWeight: '700', letterSpacing: 0.3, textTransform: 'uppercase' },
  utilityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    paddingTop: SPACE.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  utilityBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 34 },
  utilityText: { fontSize: 12.5, fontWeight: '600' },
  section: { gap: 8 },
  weatherStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.group,
    paddingVertical: 12,
    paddingHorizontal: SPACE.md,
  },
  weatherCell: { flex: 1, alignItems: 'center', gap: 2 },
  weatherVal: { fontSize: 16, fontWeight: '700', fontVariant: ['tabular-nums'] },
  weatherLbl: { fontSize: 11.5, fontWeight: '500' },
  vDiv: { width: StyleSheet.hairlineWidth, height: 28 },
  sectionHeader: {
    fontSize: 12.5,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    paddingHorizontal: 12,
  },
  group: { borderRadius: RADIUS.group, overflow: 'hidden' },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    paddingHorizontal: SPACE.lg,
    paddingVertical: 15,
    minHeight: 56,
  },
  circle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  circleNum: { fontSize: 12, fontWeight: '700' },
  actionScrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: SPACE.lg,
    paddingTop: 10,
    paddingBottom: 92,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  actionBarRow: {
    flexDirection: 'row',
    gap: 10,
  },
  callBtn: {
    flex: 1,
    minHeight: 50,
    borderRadius: RADIUS.button,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  callText: { fontSize: 15.5, fontWeight: '700', color: '#FFFFFF' },
  askBtn: {
    flex: 1,
    minHeight: 50,
    borderRadius: RADIUS.button,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  askText: { fontSize: 15.5, fontWeight: '600' },
});
