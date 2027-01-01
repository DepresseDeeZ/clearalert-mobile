import React from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ShieldCheck } from 'lucide-react-native';
import { Language } from '../lib/types';
import { COPY } from '../lib/i18n';
import { lineHeightFor, RADIUS, SPACE, TYPE, usePalette } from '../lib/theme';
import { ScalePressable } from './ScalePressable';

interface OfficialSheetProps {
  visible: boolean;
  onClose: () => void;
  source: string;
  title: string;
  officialText: string;
  summary: string;
  isTest: boolean;
  fetchedAt?: string;
  language: Language;
}

export const OfficialSheet: React.FC<OfficialSheetProps> = ({
  visible,
  onClose,
  source,
  title,
  officialText,
  summary,
  isTest,
  fetchedAt,
  language,
}) => {
  const c = usePalette();
  const t = COPY[language];

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={[styles.root, { backgroundColor: c.bg }]} edges={['top', 'bottom']}>
        <View style={[styles.header, { borderBottomColor: c.separator, backgroundColor: c.surface }]}>
          <View style={styles.titleRow}>
            <ShieldCheck size={19} color={c.blue} strokeWidth={2.2} />
            <Text style={[TYPE.headline, { color: c.label }]}>{t.actions.officialText}</Text>
          </View>
          <ScalePressable onPress={onClose} style={styles.doneBtn}>
            <Text style={[TYPE.headline, { color: c.blue }]}>{t.actions.done}</Text>
          </ScalePressable>
        </View>

        <ScrollView contentContainerStyle={styles.body}>
          <View style={styles.metaRow}>
            <Text style={[TYPE.footnote, { color: c.blue, fontWeight: '600' }]}>{source}</Text>
            {isTest && (
              <View style={[styles.pill, { backgroundColor: c.label }]}>
                <Text style={[styles.pillText, { color: c.bg }]}>{t.status.testBadge}</Text>
              </View>
            )}
          </View>

          <Text style={[TYPE.title2, { color: c.label, lineHeight: lineHeightFor(22, language) }]}>
            {title}
          </Text>

          <View style={[styles.group, { backgroundColor: c.surface }]}>
            <Text style={[styles.sectionLabel, { color: c.labelSecondary }]}>Summary</Text>
            <Text style={[TYPE.body, { color: c.label, lineHeight: lineHeightFor(17, language) }]}>
              {summary}
            </Text>
          </View>

          <View style={[styles.group, { backgroundColor: c.surface }]}>
            <Text style={[styles.sectionLabel, { color: c.labelSecondary }]}>Original official text</Text>
            <Text style={[TYPE.subheadline, { color: c.labelSecondary, lineHeight: 22 }]}>
              {officialText}
            </Text>
          </View>

          {fetchedAt ? (
            <Text style={[TYPE.caption, { color: c.labelTertiary, fontVariant: ['tabular-nums'] }]}>
              {new Date(fetchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </Text>
          ) : null}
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
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  doneBtn: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 4 },
  body: { padding: SPACE.xl, gap: SPACE.lg, paddingBottom: 40 },
  metaRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.pill },
  pillText: { fontSize: 10.5, fontWeight: '700', letterSpacing: 0.4 },
  group: { borderRadius: RADIUS.group, padding: SPACE.lg, gap: 8 },
  sectionLabel: { fontSize: 11.5, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
});
