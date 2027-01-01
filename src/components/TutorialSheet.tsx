import React, { useEffect, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeInRight, FadeOutLeft, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Activity, ArrowLeft, ArrowRight, MapPin, ShieldCheck, Volume2, X } from 'lucide-react-native';
import { RADIUS, SPACE, TYPE, usePalette } from '../lib/theme';
import { ScalePressable } from './ScalePressable';

interface TutorialSheetProps {
  visible: boolean;
  onClose: () => void;
}

const STEPS = [
  {
    key: 'live',
    eyebrow: 'Step 1 of 4: Safety rule',
    title: 'Live official alerts vs demo mode',
    body: 'ClearAlert pulls real bulletins from NOAA NWS, Germany DWD, UN/EC GDACS, and USGS. Practice scenarios are labeled DEMO DATA so they are never mistaken for real emergencies. Original agency wording stays one tap away.',
    tintKey: 'green' as const,
  },
  {
    key: 'voice',
    eyebrow: 'Step 2 of 4: Grounded AI and voice',
    title: 'Household plans in EN, HI, and DE',
    body: 'Gemini turns dense alerts into short steps tailored to your home, mobility needs, and pets. Tap Listen to hear calm Gemini voice narration, or ask grounded follow-up questions that refuse speculation.',
    tintKey: 'blue' as const,
  },
  {
    key: 'map',
    eyebrow: 'Step 3 of 4: Safe Map and Family',
    title: 'Verified places and room sync',
    body: 'Safe Map never draws artificial hazard circles and never shows shelters from another city if live lookup fails. Use your Family room code on the Family tab to sync Safe and Need help statuses across phones.',
    tintKey: 'orange' as const,
  },
  {
    key: 'metrics',
    eyebrow: 'Step 4 of 4: Live metrics',
    title: 'Sensors summarize conditions without predicting disasters',
    body: 'Open Sensors to inspect live Open-Meteo temperature, gusts, river discharge ratios, 7-day forecasts, and USGS earthquakes, complete with plain-language metric notes.',
    tintKey: 'green' as const,
  },
];

export const TutorialSheet: React.FC<TutorialSheetProps> = ({ visible, onClose }) => {
  const c = usePalette();
  const [idx, setIdx] = useState(0);
  const progress = useSharedValue(0.25);

  useEffect(() => {
    if (visible) {
      setIdx(0);
      progress.value = 0.25;
    }
  }, [visible, progress]);

  useEffect(() => {
    progress.value = withTiming((idx + 1) / STEPS.length, { duration: 240 });
  }, [idx, progress]);

  const progressStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  const step = STEPS[idx];
  const isLast = idx === STEPS.length - 1;
  const accent = step.tintKey === 'green' ? c.green : step.tintKey === 'orange' ? c.orange : c.blue;
  const accentBg = step.tintKey === 'green' ? c.greenBg : step.tintKey === 'orange' ? c.orangeBg : c.blueBg;

  const renderIcon = () => {
    if (step.key === 'live') return <ShieldCheck size={26} color={accent} strokeWidth={2} />;
    if (step.key === 'voice') return <Volume2 size={26} color={accent} strokeWidth={2} />;
    if (step.key === 'map') return <MapPin size={26} color={accent} strokeWidth={2} />;
    return <Activity size={26} color={accent} strokeWidth={2} />;
  };

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <SafeAreaView style={styles.safeWrap} edges={['top', 'bottom']}>
          <View style={[styles.dialog, { backgroundColor: c.surface, borderColor: c.separator }]}>
            <View style={styles.topRow}>
              <Text style={[styles.eyebrow, { color: c.labelSecondary }]}>{step.eyebrow}</Text>
              <ScalePressable
                onPress={onClose}
                style={[styles.closeBtn, { backgroundColor: c.fill }]}
                accessibilityLabel="Skip tour"
              >
                <X size={16} color={c.labelSecondary} strokeWidth={2.2} />
              </ScalePressable>
            </View>

            <View style={[styles.progressTrack, { backgroundColor: c.fill }]}>
              <Animated.View style={[styles.progressFill, { backgroundColor: accent }, progressStyle]} />
            </View>

            <Animated.View
              key={step.key}
              entering={FadeInRight.duration(220)}
              exiting={FadeOutLeft.duration(160)}
              style={styles.contentWrap}
            >
              <View style={[styles.iconTile, { backgroundColor: accentBg }]}>{renderIcon()}</View>
              <Text style={[TYPE.title2, { color: c.label }]}>{step.title}</Text>
              <Text style={[TYPE.body, { color: c.labelSecondary, lineHeight: 23 }]}>{step.body}</Text>
            </Animated.View>

            <View style={[styles.footer, { borderTopColor: c.separator }]}>
              <ScalePressable onPress={onClose} style={styles.skipBtn}>
                <Text style={[styles.skipText, { color: c.labelSecondary }]}>Skip tour</Text>
              </ScalePressable>

              <View style={styles.navBtns}>
                {idx > 0 && (
                  <ScalePressable
                    onPress={() => setIdx((v) => Math.max(0, v - 1))}
                    style={[styles.backBtn, { backgroundColor: c.fill }]}
                  >
                    <ArrowLeft size={15} color={c.label} strokeWidth={2.2} />
                    <Text style={[styles.backText, { color: c.label }]}>Back</Text>
                  </ScalePressable>
                )}
                <ScalePressable
                  onPress={() => (isLast ? onClose() : setIdx((v) => Math.min(STEPS.length - 1, v + 1)))}
                  style={[styles.nextBtn, { backgroundColor: c.label }]}
                >
                  <Text style={[styles.nextText, { color: c.bg }]}>
                    {isLast ? 'Start' : 'Next'}
                  </Text>
                  {!isLast && <ArrowRight size={15} color={c.bg} strokeWidth={2.2} />}
                </ScalePressable>
              </View>
            </View>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.62)',
    justifyContent: 'center',
    paddingHorizontal: SPACE.lg,
  },
  safeWrap: { width: '100%', maxWidth: 460, alignSelf: 'center' },
  dialog: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    padding: SPACE.xl,
    gap: SPACE.lg,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  eyebrow: { fontSize: 12, fontWeight: '600', letterSpacing: 0.3 },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  contentWrap: { gap: SPACE.md, minHeight: 168 },
  iconTile: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: SPACE.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  skipBtn: { minHeight: 44, justifyContent: 'center', paddingRight: 10 },
  skipText: { fontSize: 14, fontWeight: '600' },
  navBtns: { flexDirection: 'row', gap: 8 },
  backBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: RADIUS.button,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  backText: { fontSize: 14, fontWeight: '600' },
  nextBtn: {
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: RADIUS.button,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  nextText: { fontSize: 14, fontWeight: '700' },
});
