import React from 'react';
import { ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { AlertTriangle, CheckCircle2, Share2 } from 'lucide-react-native';
import { CheckInStatus, HouseholdMember } from '../lib/types';
import { COLORS, RADIUS, SPACE } from '../lib/theme';
import { ScalePressable } from './ScalePressable';

interface FamilyScreenProps {
  members: HouseholdMember[];
  familyCode: string;
  onSetStatus: (id: string, status: CheckInStatus) => void;
}

export const FamilyScreen: React.FC<FamilyScreenProps> = ({
  members,
  familyCode,
  onSetStatus,
}) => {
  const safeCount = members.filter((m) => m.status === 'safe').length;
  const helpCount = members.filter((m) => m.status === 'need_help').length;

  const shareSummary = async () => {
    const lines = [
      `ClearAlert check-in (code ${familyCode}):`,
      ...members.map(
        (m) =>
          `${m.name}: ${m.status === 'safe' ? 'Safe' : m.status === 'need_help' ? 'Needs help' : 'Pending'}`
      ),
    ].join('\n');
    await Share.share({ message: lines });
  };

  return (
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      <View style={styles.headerBlock}>
        <Text style={styles.eyebrow}>FAMILY CODE {familyCode}</Text>
        <Text style={styles.bigStatus} allowFontScaling>
          {safeCount} of {members.length} safe
          {helpCount > 0 ? `, ${helpCount} needs help` : ''}
        </Text>
        <Text style={styles.syncNote}>
          Stored on this device now. Add Supabase URL and anon key in .env to sync two phones live using supabase/family_checkin.sql.
        </Text>

        <ScalePressable onPress={shareSummary} style={styles.shareBtn}>
          <Share2 size={16} color={COLORS.ink} strokeWidth={2} />
          <Text style={styles.shareText}>Share status text</Text>
        </ScalePressable>
      </View>

      <View style={styles.list}>
        {members.map((m) => {
          const isSafe = m.status === 'safe';
          const needsHelp = m.status === 'need_help';
          return (
            <View key={m.id} style={styles.row}>
              <View style={styles.memberTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name} allowFontScaling>
                    {m.name}
                  </Text>
                  <Text style={styles.note}>
                    Age {m.age}. {m.note}
                  </Text>
                </View>
                {isSafe && <CheckCircle2 size={20} color={COLORS.safe} strokeWidth={2} />}
                {needsHelp && <AlertTriangle size={20} color={COLORS.danger} strokeWidth={2} />}
              </View>

              <View style={styles.btnRow}>
                <ScalePressable
                  onPress={() => onSetStatus(m.id, 'safe')}
                  style={[styles.statusBtn, isSafe && styles.safeActive]}
                >
                  <Text style={[styles.statusText, { color: isSafe ? '#FFFFFF' : COLORS.safe }]}>
                    I am safe
                  </Text>
                </ScalePressable>

                <ScalePressable
                  onPress={() => onSetStatus(m.id, 'need_help')}
                  style={[styles.statusBtn, { borderColor: COLORS.danger }, needsHelp && styles.helpActive]}
                >
                  <Text style={[styles.statusText, { color: needsHelp ? '#FFFFFF' : COLORS.danger }]}>
                    I need help
                  </Text>
                </ScalePressable>
              </View>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: SPACE.xl, paddingTop: SPACE.lg, paddingBottom: 40, gap: SPACE.xl },
  headerBlock: { gap: SPACE.sm },
  eyebrow: { fontSize: 12, fontWeight: '700', color: COLORS.inkMuted, letterSpacing: 0.8 },
  bigStatus: { fontSize: 30, fontWeight: '800', color: COLORS.ink, letterSpacing: -0.6 },
  syncNote: { fontSize: 13.5, color: COLORS.inkSecondary, lineHeight: 20 },
  shareBtn: {
    marginTop: 4,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: RADIUS.button,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  shareText: { fontSize: 14, fontWeight: '600', color: COLORS.ink },
  list: { borderTopWidth: 1, borderTopColor: COLORS.divider },
  row: {
    paddingVertical: SPACE.lg,
    gap: SPACE.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  memberTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { fontSize: 16.5, fontWeight: '700', color: COLORS.ink },
  note: { fontSize: 13.5, color: COLORS.inkSecondary, marginTop: 2 },
  btnRow: { flexDirection: 'row', gap: 10 },
  statusBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: COLORS.safe,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
  },
  safeActive: { backgroundColor: COLORS.safe, borderColor: COLORS.safe },
  helpActive: { backgroundColor: COLORS.danger, borderColor: COLORS.danger },
  statusText: { fontSize: 14.5, fontWeight: '700' },
});
