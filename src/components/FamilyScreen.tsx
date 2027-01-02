import React, { useState } from 'react';
import { ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { AlertTriangle, CheckCircle2, Plus, Share2 } from 'lucide-react-native';
import { CheckInStatus, HouseholdMember, Language } from '../lib/types';
import { getApiBase } from '../lib/api';
import { COPY } from '../lib/i18n';
import { RADIUS, SPACE, TYPE, usePalette } from '../lib/theme';
import { ScalePressable } from './ScalePressable';
import { TourTarget } from '../lib/tourContext';

interface FamilyScreenProps {
  members: HouseholdMember[];
  familyCode: string;
  language: Language;
  onSetStatus: (id: string, status: CheckInStatus) => void;
  onAddMember: (name: string, age: number, note: string) => void;
  onSyncMembers?: (nextMembers: HouseholdMember[], nextCode: string) => void;
}

export const FamilyScreen: React.FC<FamilyScreenProps> = ({
  members,
  familyCode,
  language,
  onSetStatus,
  onAddMember,
  onSyncMembers,
}) => {
  const c = usePalette();
  const t = COPY[language].family;

  const [newName, setNewName] = useState('');
  const [newAge, setNewAge] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [activeCode, setActiveCode] = useState(familyCode);
  const [codeInput, setCodeInput] = useState(familyCode);
  const [syncMsg, setSyncMsg] = useState('Local device copy');

  const syncWithServer = async (code: string, pushMembers?: HouseholdMember[]) => {
    const clean = code.trim().toUpperCase();
    if (clean.length < 4) return;
    setSyncMsg('Syncing...');
    try {
      if (pushMembers) {
        const resp = await fetch(`${getApiBase()}/api/family/${encodeURIComponent(clean)}/checkin`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ members: pushMembers }),
        });
        if (resp.ok) {
          setSyncMsg(`Synced ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
          return;
        }
      } else {
        const resp = await fetch(`${getApiBase()}/api/family/${encodeURIComponent(clean)}`);
        if (resp.ok) {
          const data = await resp.json();
          if (Array.isArray(data.members) && data.members.length > 0) {
            onSyncMembers?.(data.members, clean);
          }
          setActiveCode(clean);
          setSyncMsg(data.updatedAt ? 'Room synced from server' : 'Joined empty room');
          return;
        }
      }
      setSyncMsg('Server unreachable (saved locally)');
    } catch {
      setSyncMsg('Offline (saved locally)');
    }
  };

  const safeCount = members.filter((m) => m.status === 'safe').length;
  const helpCount = members.filter((m) => m.status === 'need_help').length;

  const shareSummary = async () => {
    const lines = [
      `ClearAlert (${familyCode}):`,
      ...members.map(
        (m) =>
          `${m.name}: ${m.status === 'safe' ? t.imSafe : m.status === 'need_help' ? t.needHelp : 'Pending'}`
      ),
    ].join('\n');
    await Share.share({ message: lines });
  };

  const handleAdd = () => {
    if (!newName.trim()) return;
    onAddMember(newName.trim(), Number(newAge) || 30, 'Added on device');
    setNewName('');
    setNewAge('');
    setShowAdd(false);
  };

  return (
    <ScrollView
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={styles.scroll}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.summaryCard, { backgroundColor: c.surface }]}>
        <Text style={[styles.eyebrow, { color: c.labelSecondary }]}>
          {t.codePrefix} {activeCode} · {syncMsg}
        </Text>
        <Text style={[TYPE.title1, { color: c.label }]} allowFontScaling>
          {safeCount}/{members.length} {t.safeSuffix}
          {helpCount > 0 ? `, ${helpCount} ${t.needsHelpSuffix}` : ''}
        </Text>
        <TourTarget id="family-room">
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
            <TextInput
              value={codeInput}
              onChangeText={(v) => setCodeInput(v.toUpperCase())}
              placeholder="CA-4829"
              maxLength={12}
              placeholderTextColor={c.labelTertiary}
              style={[styles.input, { flex: 1, minHeight: 38, color: c.label, borderColor: c.separatorOpaque, backgroundColor: c.bg }]}
            />
            <ScalePressable
              onPress={() => syncWithServer(codeInput)}
              style={[styles.actionPill, { backgroundColor: c.fill, minHeight: 38 }]}
            >
              <Text style={[styles.pillText, { color: c.label }]}>Join</Text>
            </ScalePressable>
            <ScalePressable
              onPress={() => syncWithServer(activeCode, members)}
              style={[styles.actionPill, { backgroundColor: c.blueBg, minHeight: 38 }]}
            >
              <Text style={[styles.pillText, { color: c.blue }]}>Sync</Text>
            </ScalePressable>
          </View>
        </TourTarget>

        <View style={styles.topBtns}>
          <ScalePressable onPress={shareSummary} style={[styles.actionPill, { backgroundColor: c.blueBg }]}>
            <Share2 size={15} color={c.blue} strokeWidth={2.1} />
            <Text style={[styles.pillText, { color: c.blue }]}>{t.shareStatus}</Text>
          </ScalePressable>
          <TourTarget id="family-add-btn">
            <ScalePressable
              onPress={() => setShowAdd((v) => !v)}
              style={[styles.actionPill, { backgroundColor: c.fill }]}
            >
              <Plus size={15} color={c.label} strokeWidth={2.2} />
              <Text style={[styles.pillText, { color: c.label }]}>{t.addMember}</Text>
            </ScalePressable>
          </TourTarget>
        </View>
      </View>

      {showAdd && (
        <View style={[styles.addCard, { backgroundColor: c.surface }]}>
          <TextInput
            value={newName}
            onChangeText={setNewName}
            placeholder="Name"
            placeholderTextColor={c.labelTertiary}
            style={[styles.input, { color: c.label, borderColor: c.separatorOpaque, backgroundColor: c.bg }]}
          />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TextInput
              value={newAge}
              onChangeText={setNewAge}
              placeholder={t.age}
              keyboardType="number-pad"
              placeholderTextColor={c.labelTertiary}
              style={[styles.input, { flex: 1, color: c.label, borderColor: c.separatorOpaque, backgroundColor: c.bg }]}
            />
            <ScalePressable onPress={handleAdd} style={[styles.addSaveBtn, { backgroundColor: c.blue }]}>
              <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 15 }}>Save</Text>
            </ScalePressable>
          </View>
        </View>
      )}

      <View style={[styles.group, { backgroundColor: c.surface }]}>
        {members.map((m, idx) => {
          const isSafe = m.status === 'safe';
          const needsHelp = m.status === 'need_help';
          return (
            <View
              key={m.id}
              style={[
                styles.row,
                idx < members.length - 1 && {
                  borderBottomWidth: StyleSheet.hairlineWidth,
                  borderBottomColor: c.separator,
                },
              ]}
            >
              <View style={styles.memberTop}>
                <View style={{ flex: 1 }}>
                  <Text style={[TYPE.headline, { fontSize: 16, color: c.label }]}>{m.name}</Text>
                  <Text style={[TYPE.footnote, { color: c.labelSecondary, marginTop: 2 }]}>
                    {t.age} {m.age}. {m.note}
                  </Text>
                </View>
                {isSafe && <CheckCircle2 size={20} color={c.green} strokeWidth={2.2} />}
                {needsHelp && <AlertTriangle size={20} color={c.red} strokeWidth={2.2} />}
              </View>

              <View style={styles.btnRow}>
                <ScalePressable
                  onPress={() => onSetStatus(m.id, 'safe')}
                  style={[styles.statusBtn, { backgroundColor: isSafe ? c.green : c.greenBg }]}
                >
                  <Text style={[styles.statusText, { color: isSafe ? '#FFFFFF' : c.green }]}>
                    {t.imSafe}
                  </Text>
                </ScalePressable>

                <ScalePressable
                  onPress={() => onSetStatus(m.id, 'need_help')}
                  style={[styles.statusBtn, { backgroundColor: needsHelp ? c.red : c.redBg }]}
                >
                  <Text style={[styles.statusText, { color: needsHelp ? '#FFFFFF' : c.red }]}>
                    {t.needHelp}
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
  scroll: { paddingHorizontal: SPACE.lg, paddingTop: SPACE.sm, paddingBottom: 120, gap: SPACE.lg },
  summaryCard: { borderRadius: RADIUS.group, padding: SPACE.xl, gap: SPACE.sm },
  eyebrow: { fontSize: 11.5, fontWeight: '600', letterSpacing: 0.6 },
  topBtns: { flexDirection: 'row', gap: 10, marginTop: 6 },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: RADIUS.button,
  },
  pillText: { fontSize: 14, fontWeight: '600' },
  addCard: { borderRadius: RADIUS.group, padding: SPACE.lg, gap: 10 },
  input: {
    minHeight: 44,
    borderRadius: 11,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    fontSize: 15,
  },
  addSaveBtn: {
    minHeight: 44,
    paddingHorizontal: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  group: { borderRadius: RADIUS.group, overflow: 'hidden' },
  row: { padding: SPACE.lg, gap: SPACE.md },
  memberTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  btnRow: { flexDirection: 'row', gap: 10 },
  statusBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: RADIUS.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusText: { fontSize: 14.5, fontWeight: '600' },
});
