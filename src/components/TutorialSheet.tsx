import React, { useEffect, useState } from 'react';
import { Dimensions, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeInRight,
  FadeOutLeft,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { ArrowLeft, ArrowRight, X } from 'lucide-react-native';
import { TabId } from '../lib/types';
import { TourRect, useTourRegistry } from '../lib/tourContext';
import { RADIUS, SPACE, TYPE, usePalette } from '../lib/theme';
import { ScalePressable } from './ScalePressable';

interface TourStep {
  key: string;
  tab: TabId;
  target: string;
  title: string;
  press: string;
  happens: string;
  see: string;
}

const STEPS: TourStep[] = [
  {
    key: 'lang',
    tab: 'now',
    target: 'header-lang',
    title: 'Switch language',
    press: 'Tap EN, HI, or DE in the top bar.',
    happens: 'Translates alerts, checklists, and voice playback into English, Hindi, or German.',
    see: 'Headlines and action buttons switch right away.',
  },
  {
    key: 'account',
    tab: 'now',
    target: 'header-account',
    title: 'Google or email sign-in',
    press: 'Tap the Account icon.',
    happens: 'Opens Google Sign-In (Supabase) and email sign-in to sync supplies and your family room. Alerts work without an account.',
    see: 'The icon turns green once signed in.',
  },
  {
    key: 'settings',
    tab: 'now',
    target: 'header-settings',
    title: 'GPS location and settings',
    press: 'Tap the gear icon.',
    happens: 'Choose your city, detect live GPS location, switch appearance, or replay this tour anytime.',
    see: 'Your city name updates under ClearAlert.',
  },
  {
    key: 'live',
    tab: 'now',
    target: 'now-live-btn',
    title: 'Live alerts vs test mode',
    press: 'Tap Live or a test simulation chip.',
    happens: 'Live pulls official NOAA NWS, DWD, or GDACS alerts. Drills let you practice safely.',
    see: 'The status pill shows NWS/DWD OFFICIAL or TEST SIMULATION.',
  },
  {
    key: 'official',
    tab: 'now',
    target: 'now-official-btn',
    title: 'Read the original warning',
    press: 'Tap Official text.',
    happens: 'Opens the unmodified agency wording right beside the plain summary.',
    see: 'You can always verify what the government agency actually said.',
  },
  {
    key: 'map',
    tab: 'now',
    target: 'now-map-btn',
    title: 'Open Safe Map',
    press: 'Tap Map.',
    happens: 'Opens a full-screen map showing verified nearby facilities and Google Routes turn-by-turn navigation.',
    see: 'Shows only real facilities near you, with zero fake danger circles.',
  },
  {
    key: 'listen',
    tab: 'now',
    target: 'now-listen-btn',
    title: 'Hear spoken guidance',
    press: 'Tap Listen.',
    happens: 'Plays cached Gemini voice audio. If slow or offline, instant device speech starts in under 4.5 seconds.',
    see: 'The button switches to Stop while speaking.',
  },
  {
    key: 'sensors',
    tab: 'now',
    target: 'now-sensors-btn',
    title: 'Weather, forecast and local news',
    press: 'Tap Sensors.',
    happens: 'Opens 12-hour and 7-day forecasts, river flow, earthquakes, and local news strictly for your current city and country.',
    see: 'Scroll down for plain-language explanations of every metric.',
  },
  {
    key: 'ask',
    tab: 'now',
    target: 'now-ask-btn',
    title: 'Emergency call and Ask AI',
    press: 'Tap Call for immediate danger, or Ask to question the active alert.',
    happens: 'Call dials your verified local emergency number. Ask answers strictly from the official alert text.',
    see: 'Grounded replies quote the source sentence or refuse guesses.',
  },
  {
    key: 'prepare',
    tab: 'prepare',
    target: 'prepare-photo-btn',
    title: 'Check supplies with a photo',
    press: 'Tap Scan photo or open Offline Card.',
    happens: 'Gemini checks clearly visible items for your household size and notes what seems missing for 72 hours.',
    see: 'Readiness percentage and missing items update right on this tab.',
  },
  {
    key: 'guides',
    tab: 'guides',
    target: 'guides-union',
    title: 'Combine crisis guides',
    press: 'Tap two or more hazards like Quake + Tsunami.',
    happens: 'Merges official FEMA, BBK, CDC, WHO, and ICRC steps into one checklist.',
    see: 'The combined plan appears below with a grounded Q&A box.',
  },
  {
    key: 'family-room',
    tab: 'family',
    target: 'family-room',
    title: 'Sync your family room code',
    press: 'Enter your code (like CA-4829), tap Join, then tap Sync.',
    happens: 'Shares Safe and Need help updates across phones and the website.',
    see: 'The header line confirms when your room last synced.',
  },
  {
    key: 'family-add',
    tab: 'family',
    target: 'family-add-btn',
    title: 'Add a family member',
    press: 'Tap Add member.',
    happens: 'Opens the form to save a person, age, and safety note into your household.',
    see: 'Their card appears below with one-tap Safe and Need help buttons.',
  },
];

interface TutorialSheetProps {
  visible: boolean;
  onClose: () => void;
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
}

const PAD = 6;

export const TutorialSheet: React.FC<TutorialSheetProps> = ({
  visible,
  onClose,
  activeTab,
  onSelectTab,
}) => {
  const c = usePalette();
  const registry = useTourRegistry();
  const [idx, setIdx] = useState(0);
  const [hasRect, setHasRect] = useState(false);

  const win = Dimensions.get('window');
  const step = STEPS[idx];
  const isLast = idx === STEPS.length - 1;

  const sx = useSharedValue(win.width / 2 - 40);
  const sy = useSharedValue(win.height / 2 - 20);
  const sw = useSharedValue(80);
  const sh = useSharedValue(40);
  const prog = useSharedValue(1 / STEPS.length);

  useEffect(() => {
    if (visible) {
      setIdx(0);
      prog.value = 1 / STEPS.length;
    }
  }, [visible, prog]);

  useEffect(() => {
    if (!visible) return;
    prog.value = withTiming((idx + 1) / STEPS.length, { duration: 220 });
    if (activeTab !== step.tab) {
      onSelectTab(step.tab);
    }

    let cancelled = false;
    const waitMs = activeTab !== step.tab ? 220 : 80;
    const timer = setTimeout(async () => {
      if (!registry || cancelled) return;
      const rect: TourRect | null = await registry.measureTarget(step.target);
      if (cancelled) return;
      if (rect) {
        setHasRect(true);
        const rx = Math.max(4, rect.x - PAD);
        const ry = Math.max(4, rect.y - PAD);
        const rw = Math.min(win.width - rx - 4, rect.width + PAD * 2);
        const rh = Math.min(win.height - ry - 4, rect.height + PAD * 2);
        sx.value = withTiming(rx, { duration: 260 });
        sy.value = withTiming(ry, { duration: 260 });
        sw.value = withTiming(Math.max(28, rw), { duration: 260 });
        sh.value = withTiming(Math.max(28, rh), { duration: 260 });
      } else {
        setHasRect(false);
      }
    }, waitMs);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [visible, idx, activeTab, step.tab, step.target, onSelectTab, registry, sx, sy, sw, sh, prog, win.width, win.height]);

  const progressStyle = useAnimatedStyle(() => ({
    width: `${prog.value * 100}%`,
  }));

  const topScrimStyle = useAnimatedStyle(() => ({
    top: 0,
    left: 0,
    right: 0,
    height: Math.max(0, sy.value),
  }));
  const bottomScrimStyle = useAnimatedStyle(() => ({
    top: sy.value + sh.value,
    left: 0,
    right: 0,
    bottom: 0,
  }));
  const leftScrimStyle = useAnimatedStyle(() => ({
    top: sy.value,
    left: 0,
    width: Math.max(0, sx.value),
    height: sh.value,
  }));
  const rightScrimStyle = useAnimatedStyle(() => ({
    top: sy.value,
    left: sx.value + sw.value,
    right: 0,
    height: sh.value,
  }));
  const ringStyle = useAnimatedStyle(() => ({
    top: sy.value,
    left: sx.value,
    width: sw.value,
    height: sh.value,
  }));

  if (!visible) return null;

  // Keep coach card away from the circled button: dock bottom by default, or top for bottom-area controls
  const dockTop = step.target === 'now-ask-btn';

  return (
    <View style={styles.overlay} pointerEvents="box-none">
      {hasRect ? (
        <>
          <Animated.View style={[styles.scrim, topScrimStyle]} />
          <Animated.View style={[styles.scrim, bottomScrimStyle]} />
          <Animated.View style={[styles.scrim, leftScrimStyle]} />
          <Animated.View style={[styles.scrim, rightScrimStyle]} />
          <Animated.View
            pointerEvents="none"
            style={[styles.ring, { borderColor: c.blue }, ringStyle]}
          />
        </>
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.fullScrim]} />
      )}

      <View
        style={[
          styles.card,
          dockTop ? { top: 88 } : { bottom: 96 },
          { backgroundColor: c.surface, borderColor: c.separatorOpaque },
        ]}
      >
        <View style={styles.topRow}>
          <Text style={[styles.eyebrow, { color: c.blue }]}>
            Step {idx + 1} of {STEPS.length}
          </Text>
          <ScalePressable
            onPress={onClose}
            style={[styles.closeBtn, { backgroundColor: c.fill }]}
            accessibilityLabel="Skip tour"
          >
            <X size={15} color={c.labelSecondary} strokeWidth={2.2} />
          </ScalePressable>
        </View>

        <View style={[styles.track, { backgroundColor: c.fill }]}>
          <Animated.View style={[styles.fill, { backgroundColor: c.blue }, progressStyle]} />
        </View>

        <Animated.View
          key={step.key}
          entering={FadeInRight.duration(200)}
          exiting={FadeOutLeft.duration(120)}
          style={styles.copyWrap}
        >
          <Text style={[TYPE.headline, { fontSize: 16.5, color: c.label }]}>{step.title}</Text>
          <Text style={[styles.rowText, { color: c.labelSecondary }]}>
            <Text style={[styles.rowLabel, { color: c.label }]}>Press this: </Text>
            {step.press}
          </Text>
          <Text style={[styles.rowText, { color: c.labelSecondary }]}>
            <Text style={[styles.rowLabel, { color: c.label }]}>What happens: </Text>
            {step.happens}
          </Text>
          <Text style={[styles.rowText, { color: c.labelSecondary }]}>
            <Text style={[styles.rowLabel, { color: c.label }]}>How to see it: </Text>
            {step.see}
          </Text>
        </Animated.View>

        <View style={[styles.footer, { borderTopColor: c.separator }]}>
          <ScalePressable onPress={onClose} style={styles.skipBtn}>
            <Text style={[styles.skipText, { color: c.labelSecondary }]}>Skip</Text>
          </ScalePressable>
          <View style={styles.navRow}>
            {idx > 0 && (
              <ScalePressable
                onPress={() => setIdx((v) => Math.max(0, v - 1))}
                style={[styles.backBtn, { backgroundColor: c.fill }]}
              >
                <ArrowLeft size={14} color={c.label} strokeWidth={2.2} />
                <Text style={[styles.backText, { color: c.label }]}>Back</Text>
              </ScalePressable>
            )}
            <ScalePressable
              onPress={() => (isLast ? onClose() : setIdx((v) => Math.min(STEPS.length - 1, v + 1)))}
              style={[styles.nextBtn, { backgroundColor: c.label }]}
            >
              <Text style={[styles.nextText, { color: c.bg }]}>{isLast ? 'Done' : 'Next'}</Text>
              {!isLast && <ArrowRight size={14} color={c.bg} strokeWidth={2.2} />}
            </ScalePressable>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 60,
  },
  fullScrim: { backgroundColor: 'rgba(0,0,0,0.68)' },
  scrim: { position: 'absolute', backgroundColor: 'rgba(0,0,0,0.68)' },
  ring: {
    position: 'absolute',
    borderRadius: 16,
    borderWidth: 2.5,
  },
  card: {
    position: 'absolute',
    left: 14,
    right: 14,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    padding: SPACE.lg,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.28,
    shadowRadius: 22,
    elevation: 12,
  },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  eyebrow: { fontSize: 11.5, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase' },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  track: { height: 4, borderRadius: 2, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 2 },
  copyWrap: { gap: 5 },
  rowText: { fontSize: 13, lineHeight: 18 },
  rowLabel: { fontWeight: '700' },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  skipBtn: { minHeight: 38, justifyContent: 'center', paddingRight: 10 },
  skipText: { fontSize: 13.5, fontWeight: '600' },
  navRow: { flexDirection: 'row', gap: 8 },
  backBtn: {
    minHeight: 38,
    paddingHorizontal: 12,
    borderRadius: RADIUS.button,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  backText: { fontSize: 13.5, fontWeight: '600' },
  nextBtn: {
    minHeight: 38,
    paddingHorizontal: 16,
    borderRadius: RADIUS.button,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  nextText: { fontSize: 13.5, fontWeight: '700' },
});
