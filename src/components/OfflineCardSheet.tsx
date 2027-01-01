import React from 'react';
import { Linking, Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Phone, X } from 'lucide-react-native';
import { ActionStep, HouseholdMember } from '../lib/types';
import { PADERBORN } from '../data/presets';
import { COLORS, RADIUS, SPACE } from '../lib/theme';
import { ScalePressable } from './ScalePressable';

interface OfflineCardSheetProps {
  visible: boolean;
  onClose: () => void;
  headline: string;
  steps: ActionStep[];
  members: HouseholdMember[];
  savedAt?: string;
}

export const OfflineCardSheet: React.FC<OfflineCardSheetProps> = ({
  visible,
  onClose,
  headline,
  steps,
  members,
  savedAt,
}) => {
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <Text style={styles.headerLabel}>SAVED FOR OFFLINE USE</Text>
          <ScalePressable onPress={onClose} style={styles.closeBtn} accessibilityLabel="Close offline card">
            <X size={20} color="#FFFFFF" strokeWidth={2} />
          </ScalePressable>
        </View>

        <ScrollView contentContainerStyle={styles.body}>
          <Text style={styles.headline} allowFontScaling>
            {headline}
          </Text>
          {savedAt ? (
            <Text style={styles.saved}>
              Saved {new Date(savedAt).toLocaleString([], { hour: '2-digit', minute: '2-digit', month: 'short', day: 'numeric' })}
            </Text>
          ) : null}

          <View style={styles.divider} />

          <Text style={styles.sectionLabel}>Top steps</Text>
          {steps.slice(0, 3).map((s, idx) => (
            <Text key={s.id} style={styles.stepText} allowFontScaling>
              {idx + 1}. {s.title}
            </Text>
          ))}

          <View style={styles.divider} />

          <Text style={styles.sectionLabel}>People at home</Text>
          {members.map((m) => (
            <Text key={m.id} style={styles.memberText} allowFontScaling>
              {m.name} ({m.age}): {m.note}
            </Text>
          ))}

          <View style={styles.divider} />

          <Text style={styles.sectionLabel}>Verified emergency numbers</Text>
          {PADERBORN.emergencyNumbers.map((em) => (
            <ScalePressable
              key={em.number}
              onPress={() => Linking.openURL(`tel:${em.number}`)}
              style={styles.callRow}
            >
              <View style={styles.callLeft}>
                <Phone size={18} color="#FFFFFF" strokeWidth={2} />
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
  root: { flex: 1, backgroundColor: '#111315' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACE.xl,
    paddingVertical: SPACE.md,
  },
  headerLabel: { fontSize: 12, fontWeight: '700', color: '#A3A9B3', letterSpacing: 1 },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#25292E',
  },
  body: { padding: SPACE.xl, gap: SPACE.md, paddingBottom: 40 },
  headline: { fontSize: 28, fontWeight: '800', color: '#FFFFFF', lineHeight: 34, letterSpacing: -0.6 },
  saved: { fontSize: 13, color: '#A3A9B3', fontVariant: ['tabular-nums'] },
  divider: { height: 1, backgroundColor: '#2C3138', marginVertical: SPACE.sm },
  sectionLabel: { fontSize: 12, fontWeight: '700', color: '#A3A9B3', textTransform: 'uppercase', letterSpacing: 0.7 },
  stepText: { fontSize: 19, fontWeight: '600', color: '#FFFFFF', lineHeight: 26 },
  memberText: { fontSize: 15, color: '#D7DBE0', lineHeight: 22 },
  callRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.danger,
    borderRadius: RADIUS.button,
    paddingHorizontal: 16,
    minHeight: 54,
  },
  callLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  callLabel: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  callNum: { fontSize: 20, fontWeight: '800', color: '#FFFFFF', fontVariant: ['tabular-nums'] },
});
