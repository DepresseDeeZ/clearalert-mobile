import React from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowRight, Globe, MapPin, ShieldCheck, Volume2, WifiOff } from 'lucide-react-native';
import { Language } from '../lib/types';
import { COPY } from '../lib/i18n';
import { lineHeightFor, RADIUS, SPACE, TYPE, usePalette } from '../lib/theme';
import { ScalePressable } from './ScalePressable';

interface WelcomeScreenProps {
  language: Language;
  onLanguageChange: (l: Language) => void;
  onContinue: () => void;
}

const LANG_CHOICES: { code: Language; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'de', label: 'Deutsch' },
];

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  language,
  onLanguageChange,
  onContinue,
}) => {
  const c = usePalette();
  const t = COPY[language].welcome;

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.bg }]} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <View style={styles.brandRow}>
            <Image
              source={require('../../assets/icon.png')}
              style={styles.logo}
              resizeMode="cover"
            />
            <Text style={[styles.brandName, { color: c.label }]}>ClearAlert</Text>
          </View>

          <Text
            style={[
              TYPE.largeTitle,
              {
                color: c.label,
                fontSize: 36,
                lineHeight: lineHeightFor(36, language),
                marginTop: SPACE.xl,
                letterSpacing: -0.9,
              },
            ]}
            allowFontScaling
          >
            {t.title}
          </Text>
          <Text
            style={[
              TYPE.body,
              { color: c.labelSecondary, lineHeight: lineHeightFor(17, language), marginTop: 10 },
            ]}
            allowFontScaling
          >
            {t.subtitle}
          </Text>
        </View>

        {/* Clean hairline trust & capability list (no colored box slop) */}
        <View style={[styles.group, { backgroundColor: c.surface }]}>
          {[
            { icon: Globe, text: 'Live US NWS, Germany DWD, and global UN/EC GDACS alerts' },
            { icon: MapPin, text: 'Street-by-street shelter routing and direct Google Maps link' },
            { icon: Volume2, text: 'Calm voice readouts in English, Hindi, and German' },
            { icon: ShieldCheck, text: 'Verbatim official source shown beside every action plan' },
            { icon: WifiOff, text: 'Offline emergency card cached directly on your phone' },
          ].map((item, idx, arr) => {
            const Icon = item.icon;
            return (
              <View
                key={item.text}
                style={[
                  styles.featureRow,
                  idx < arr.length - 1 && {
                    borderBottomColor: c.separator,
                    borderBottomWidth: StyleSheet.hairlineWidth,
                  },
                ]}
              >
                <Icon size={18} color={c.labelSecondary} strokeWidth={1.8} />
                <Text
                  style={[TYPE.subheadline, { color: c.label, flex: 1, lineHeight: lineHeightFor(15, language) }]}
                  allowFontScaling
                >
                  {item.text}
                </Text>
              </View>
            );
          })}
        </View>

        {/* Language picker */}
        <View style={{ gap: 10 }}>
          <Text style={[styles.sectionLabel, { color: c.labelSecondary }]}>{t.pickLanguage}</Text>
          <View style={[styles.langRow, { backgroundColor: c.surface }]}>
            {LANG_CHOICES.map((opt) => {
              const active = language === opt.code;
              return (
                <ScalePressable
                  key={opt.code}
                  onPress={() => onLanguageChange(opt.code)}
                  style={[styles.langOption, active && { backgroundColor: c.label }]}
                >
                  <Text
                    style={[
                      TYPE.subheadline,
                      {
                        fontWeight: active ? '600' : '500',
                        color: active ? c.bg : c.label,
                      },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </ScalePressable>
              );
            })}
          </View>
        </View>
      </ScrollView>

      <View style={[styles.ctaWrap, { backgroundColor: c.bg, borderTopColor: c.separator }]}>
        <ScalePressable onPress={onContinue} style={[styles.ctaBtn, { backgroundColor: c.label }]}>
          <Text style={[styles.ctaText, { color: c.bg }]}>{t.cta}</Text>
          <ArrowRight size={18} color={c.bg} strokeWidth={2.3} />
        </ScalePressable>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: { paddingHorizontal: SPACE.xl, paddingTop: SPACE.xxl, paddingBottom: 120, gap: SPACE.xl },
  hero: { gap: 4 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logo: { width: 44, height: 44, borderRadius: 11 },
  brandName: { fontSize: 18, fontWeight: '700', letterSpacing: -0.4 },
  group: { borderRadius: RADIUS.group, overflow: 'hidden' },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: SPACE.lg,
    paddingVertical: 14,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.3,
    paddingHorizontal: 4,
  },
  langRow: {
    flexDirection: 'row',
    borderRadius: RADIUS.group,
    padding: 5,
    gap: 5,
  },
  langOption: {
    flex: 1,
    minHeight: 44,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: SPACE.xl,
    paddingVertical: SPACE.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  ctaBtn: {
    minHeight: 54,
    borderRadius: RADIUS.button,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaText: { fontSize: 16.5, fontWeight: '600' },
});
