import React from 'react';
import { ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { AlertTriangle, CheckCircle2, Share2, Users } from 'lucide-react-native';
import { CheckInStatus, HouseholdMember } from '../lib/types';
import { THEME } from '../lib/theme';
import { ScalePressable } from './ScalePressable';

interface FamilyScreenProps {
  members: HouseholdMember[];
  onSetStatus: (id: string, status: CheckInStatus) => void;
}

export const FamilyScreen: React.FC<FamilyScreenProps> = ({ members, onSetStatus }) => {
  const safeCount = members.filter((m) => m.status === 'safe').length;
  const helpCount = members.filter((m) => m.status === 'need_help').length;

  const shareStatus = async () => {
    const text = [
      `ClearAlert Family Check-In (Paderborn):`,
      ...members.map(
        (m) => `• ${m.name}: ${m.status === 'safe' ? 'SAFE' : m.status === 'need_help' ? 'NEEDS HELP' : 'PENDING'}`
      ),
    ].join('\n');
    await Share.share({ message: text });
  };

  return (
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      <View style={styles.summaryCard}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={styles.avatar}>
            <Users size={20} color={THEME.ready} />
          </View>
          <View>
            <Text style={styles.title}>Family Check-In</Text>
            <Text style={styles.meta}>
              {safeCount}/{members.length} safe
              {helpCount > 0 ? ` • ${helpCount} need help` : ''}
            </Text>
          </View>
        </View>

        <ScalePressable onPress={shareStatus} style={styles.shareBtn}>
          <Share2 size={14} color={THEME.ink} />
          <Text style={styles.shareText}>Share</Text>
        </ScalePressable>
      </View>

      {members.map((m) => (
        <View
          key={m.id}
          style={[
            styles.card,
            m.status === 'safe' && { borderColor: THEME.readyBorder },
            m.status === 'need_help' && { borderColor: THEME.urgentBorder, backgroundColor: THEME.urgentBg },
          ]}
        >
          <View style={styles.memberTop}>
            <View>
              <Text style={styles.name}>{m.name}</Text>
              <Text style={styles.note}>
                {m.role.toUpperCase()} &bull; {m.age}y &bull; {m.note}
              </Text>
            </View>
            {m.status === 'safe' && <CheckCircle2 size={18} color={THEME.ready} />}
            {m.status === 'need_help' && <AlertTriangle size={18} color={THEME.urgent} />}
          </View>

          <View style={styles.btnRow}>
            <ScalePressable
              onPress={() => onSetStatus(m.id, 'safe')}
              style={[
                styles.statusBtn,
                m.status === 'safe' && { backgroundColor: THEME.ready, borderColor: THEME.ready },
              ]}
            >
              <Text style={[styles.statusText, m.status === 'safe' && { color: '#FFF' }]}>I’m safe</Text>
            </ScalePressable>
            <ScalePressable
              onPress={() => onSetStatus(m.id, 'need_help')}
              style={[
                styles.statusBtn,
                { borderColor: THEME.urgentBorder },
                m.status === 'need_help' && { backgroundColor: THEME.urgent, borderColor: THEME.urgent },
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  { color: THEME.urgent },
                  m.status === 'need_help' && { color: '#FFF' },
                ]}
              >
                I need help
              </Text>
            </ScalePressable>
          </View>
        </View>
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll: { padding: 16, gap: 12, paddingBottom: 32 },
  summaryCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: THEME.surface,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: THEME.radiusCard,
    padding: 16,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: THEME.readyBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 17, fontWeight: '800', color: THEME.ink },
  meta: { fontSize: 12, color: THEME.inkMuted, fontVariant: ['tabular-nums'] },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: THEME.borderStrong,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 11,
  },
  shareText: { fontSize: 12, fontWeight: '700', color: THEME.ink },
  card: {
    backgroundColor: THEME.surface,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: THEME.radiusCard,
    padding: 16,
    gap: 12,
  },
  memberTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontSize: 15, fontWeight: '700', color: THEME.ink },
  note: { fontSize: 12, color: THEME.inkSecondary, marginTop: 2 },
  btnRow: { flexDirection: 'row', gap: 10 },
  statusBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: THEME.readyBorder,
    borderRadius: 11,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: THEME.surface,
  },
  statusText: { fontSize: 13, fontWeight: '700', color: THEME.ready },
});
