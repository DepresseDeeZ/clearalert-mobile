import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowRight, Check, FileText, ShieldCheck, WifiOff } from 'lucide-react-native';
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
          <View style={[styles.mark, { backgroundColor: c.label }]}>
            <ShieldCheck size={24} color={c.bg} strokeWidth={2.2} />
          </View>
          <Text style={[styles.eyebrow, { color: c.labelSecondary }]}>{t.eyebrow}</Text>
          <Text
            style={[
              TYPE.largeTitle,
              { color: c.label, lineHeight: lineHeightFor(34, language), marginTop: 4 },
            ]}
            allowFontScaling
          >
            {t.title}
          </Text>
          <Text
            style={[TYPE.body, { color: c.labelSecondary, lineHeight: lineHeightFor(17, language), marginTop: 10 }]}
            allowFontScaling
          >
            {t.subtitle}
          </Text>
        </View>

        {/* Grouped inset Apple-style trust list */}
        <View style={[styles.group, { backgroundColor: c.surface }]}>
          <View style={[styles.featureRow, { borderBottomColor: c.separator, borderBottomWidth: StyleSheet.hairlineWidth }]}>
            <View style={[styles.iconTile, { backgroundColor: c.greenBg }]}>
              <Check size={17} color={c.green} strokeWidth={2.4} />
            </View>
            <Text style={[TYPE.subheadline, { color: c.label, flex: 1, lineHeight: lineHeightFor(15, language) }]} allowFontScaling>
              {t.point1}
            </Text>
          </View>

          <View style={[styles.featureRow, { borderBottomColor: c.separator, borderBottomWidth: StyleSheet.hairlineWidth }]}>
            <View style={[styles.iconTile, { backgroundColor: c.blueBg }]}>
              <FileText size={17} color={c.blue} strokeWidth={2.1} />
            </View>
            <Text style={[TYPE.subheadline, { color: c.label, flex: 1, lineHeight: lineHeightFor(15, language) }]} allowFontScaling>
              {t.point2}
            </Text>
          </View>

          <View style={styles.featureRow}>
            <View style={[styles.iconTile, { backgroundColor: c.orangeBg }]}>
              <WifiOff size={17} color={c.orange} strokeWidth={2.1} />
            </View>
            <Text style={[TYPE.subheadline, { color: c.label, flex: 1, lineHeight: lineHeightFor(15, language) }]} allowFontScaling>
              {t.point3}
            </Text>
          </View>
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
                  style={[
                    styles.langOption,
                    active && { backgroundColor: c.blueBg },
                  ]}
                >
                  <Text
                    style={[
                      TYPE.subheadline,
                      {
                        fontWeight: active ? '700' : '500',
                        color: active ? c.blue : c.label,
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
        <ScalePressable onPress={onContinue} style={[styles.ctaBtn, { backgroundColor: c.blue }]}>
          <Text style={styles.ctaText}>{t.cta}</Text>
          <ArrowRight size={18} color="#FFFFFF" strokeWidth={2.4} />
        </ScalePressable>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: { paddingHorizontal: SPACE.xl, paddingTop: SPACE.xxxl, paddingBottom: 120, gap: SPACE.xxl },
  hero: { gap: 4 },
  mark: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACE.md,
  },
  eyebrow: { fontSize: 12, fontWeight: '600', letterSpacing: 0.7 },
  group: { borderRadius: RADIUS.group, overflow: 'hidden' },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: SPACE.lg,
    paddingVertical: 14,
  },
  iconTile: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionLabel: { fontSize: 12.5, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5, paddingHorizontal: 4 },
  langRow: {
    flexDirection: 'row',
    borderRadius: RADIUS.group,
    padding: 6,
    gap: 6,
  },
  langOption: {
    flex: 1,
    minHeight: 46,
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
  ctaText: { color: '#FFFFFF', fontSize: 17, fontWeight: '600' },
});
