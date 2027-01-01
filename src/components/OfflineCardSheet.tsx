import React from 'react';
import { Linking, Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Phone } from 'lucide-react-native';
import { ActionStep, HouseholdMember, Language } from '../lib/types';
import { COPY } from '../lib/i18n';
import { PADERBORN } from '../data/presets';
import { lineHeightFor, RADIUS, SPACE, TYPE } from '../lib/theme';
import { ScalePressable } from './ScalePressable';
import { SlideToCall } from './ui/SlideToCall';

interface OfflineCardSheetProps {
  visible: boolean;
  onClose: () => void;
  headline: string;
  steps: ActionStep[];
  members: HouseholdMember[];
  savedAt?: string;
  language: Language;
}

export const OfflineCardSheet: React.FC<OfflineCardSheetProps> = ({
  visible,
  onClose,
  headline,
  steps,
  members,
  savedAt,
  language,
}) => {
  const t = COPY[language];

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <Text style={styles.headerLabel}>SAVED OFFLINE</Text>
          <ScalePressable onPress={onClose} style={styles.doneBtn}>
            <Text style={styles.doneText}>{t.actions.done}</Text>
          </ScalePressable>
        </View>

        <ScrollView contentContainerStyle={styles.body}>
          <Text style={[TYPE.title1, { color: '#FFFFFF', lineHeight: lineHeightFor(28, language) }]}>
            {headline}
          </Text>
          {savedAt ? (
            <Text style={styles.saved}>
              {new Date(savedAt).toLocaleString([], { hour: '2-digit', minute: '2-digit', month: 'short', day: 'numeric' })}
            </Text>
          ) : null}

          <View style={styles.divider} />
          <Text style={styles.sectionLabel}>{t.actions.whatToDo}</Text>
          {steps.slice(0, 3).map((s, idx) => (
            <Text key={s.id} style={[styles.stepText, { lineHeight: lineHeightFor(19, language) }]}>
              {idx + 1}. {s.title}
            </Text>
          ))}

          <View style={styles.divider} />
          <Text style={styles.sectionLabel}>{t.welcome.homePeople}</Text>
          {members.map((m) => (
            <Text key={m.id} style={styles.memberText}>
              {m.name} ({m.age}): {m.note}
            </Text>
          ))}

          <View style={styles.divider} />
          <SlideToCall
            label="Slide to call 112"
            onComplete={() => Linking.openURL('tel:112')}
          />
          {PADERBORN.emergencyNumbers.slice(1).map((em) => (
            <ScalePressable
              key={em.number}
              onPress={() => Linking.openURL(`tel:${em.number}`)}
              style={styles.callRow}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Phone size={18} color="#FFFFFF" strokeWidth={2.2} />
                <Text style={styles.callLabel}>{em.label}</Text>
              </View>
              <Text style={styles.callNum}>{em.number}</Text>
            </ScalePressable>
          ))}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000000' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACE.xl,
    paddingVertical: SPACE.md,
  },
  headerLabel: { fontSize: 12, fontWeight: '700', color: '#8E8E93', letterSpacing: 1 },
  doneBtn: { minHeight: 40, justifyContent: 'center' },
  doneText: { fontSize: 17, fontWeight: '600', color: '#0A84FF' },
  body: { padding: SPACE.xl, gap: SPACE.md, paddingBottom: 40 },
  saved: { fontSize: 13, color: '#8E8E93', fontVariant: ['tabular-nums'] },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: '#38383A', marginVertical: SPACE.sm },
  sectionLabel: { fontSize: 11.5, fontWeight: '700', color: '#8E8E93', textTransform: 'uppercase', letterSpacing: 0.7 },
  stepText: { fontSize: 19, fontWeight: '600', color: '#FFFFFF' },
  memberText: { fontSize: 15, color: '#D1D1D6', lineHeight: 22 },
  callRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FF453A',
    borderRadius: RADIUS.button,
    paddingHorizontal: 16,
    minHeight: 54,
  },
  callLabel: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  callNum: { fontSize: 20, fontWeight: '800', color: '#FFFFFF', fontVariant: ['tabular-nums'] },
});
