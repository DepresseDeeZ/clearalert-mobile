import React from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ShieldCheck, X } from 'lucide-react-native';
import { COLORS, RADIUS, SPACE } from '../lib/theme';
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
}) => {
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <ShieldCheck size={20} color={COLORS.official} strokeWidth={2} />
            <Text style={styles.headerTitle} allowFontScaling>
              Official alert text
            </Text>
          </View>
          <ScalePressable onPress={onClose} style={styles.closeBtn} accessibilityLabel="Close official alert">
            <X size={20} color={COLORS.ink} strokeWidth={2} />
          </ScalePressable>
        </View>

        <ScrollView contentContainerStyle={styles.body}>
          <View style={styles.metaRow}>
            <Text style={styles.source}>{source}</Text>
            {isTest && (
              <View style={styles.testPill}>
                <Text style={styles.testText}>TEST SIMULATION</Text>
              </View>
            )}
          </View>

          <Text style={styles.alertTitle} allowFontScaling>
            {title}
          </Text>

          <Text style={styles.sectionLabel}>Plain summary</Text>
          <Text style={styles.summary} allowFontScaling>
            {summary}
          </Text>

          <View style={styles.divider} />

          <Text style={styles.sectionLabel}>Official text (unchanged)</Text>
          <Text style={styles.rawText} allowFontScaling>
            {officialText}
          </Text>

          {fetchedAt ? (
            <Text style={styles.timestamp}>
              Last checked {new Date(fetchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </Text>
          ) : null}

          <Text style={styles.note}>
            ClearAlert never invents warnings or edits official text. You can always read the original words right here.
          </Text>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.canvas },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACE.xl,
    paddingVertical: SPACE.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
    backgroundColor: COLORS.surface,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerTitle: { fontSize: 17, fontWeight: '700', color: COLORS.ink },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceMuted,
  },
  body: { padding: SPACE.xl, gap: SPACE.md, paddingBottom: 40 },
  metaRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  source: { fontSize: 13, fontWeight: '600', color: COLORS.official },
  testPill: {
    backgroundColor: COLORS.ink,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  testText: { fontSize: 11, fontWeight: '700', color: '#FFFFFF', letterSpacing: 0.4 },
  alertTitle: { fontSize: 22, fontWeight: '800', color: COLORS.ink, lineHeight: 28 },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: 4,
  },
  summary: { fontSize: 16, lineHeight: 24, color: COLORS.ink },
  divider: { height: 1, backgroundColor: COLORS.divider, marginVertical: SPACE.sm },
  rawText: { fontSize: 15, lineHeight: 23, color: COLORS.inkSecondary },
  timestamp: { fontSize: 12, color: COLORS.inkMuted, fontVariant: ['tabular-nums'], marginTop: 8 },
  note: { fontSize: 13, lineHeight: 19, color: COLORS.inkMuted, marginTop: 12 },
});
