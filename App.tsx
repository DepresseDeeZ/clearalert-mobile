import React, { useCallback, useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Activity, Bell, MapPin, Package, ShieldAlert, Users } from 'lucide-react-native';
import {
  AlertMode,
  CheckInStatus,
  HouseholdMember,
  Language,
  LiveDwdAlert,
  LiveHazardData,
  Shelter,
  SupplyItem,
  TabId,
} from './src/lib/types';
import { THEME } from './src/lib/theme';
import { fetchLiveDwdAlerts, fetchLiveHazards, fetchShelters } from './src/lib/api';
import { FALLBACK_SHELTERS, INITIAL_MEMBERS, INITIAL_SUPPLIES } from './src/data/presets';
import { ScalePressable } from './src/components/ScalePressable';
import { AlertScreen } from './src/components/AlertScreen';
import { MapScreen } from './src/components/MapScreen';
import { SuppliesScreen } from './src/components/SuppliesScreen';
import { MonitorScreen } from './src/components/MonitorScreen';
import { FamilyScreen } from './src/components/FamilyScreen';

const STORAGE_KEY = '@clearalert_mobile_v1';

export default function App() {
  const [tab, setTab] = useState<TabId>('alert');
  const [language, setLanguage] = useState<Language>('en');
  const [mode, setMode] = useState<AlertMode>('live');

  const [liveAlerts, setLiveAlerts] = useState<LiveDwdAlert[]>([]);
  const [liveSource, setLiveSource] = useState('DWD Official (BrightSky)');
  const [hazards, setHazards] = useState<LiveHazardData | null>(null);
  const [shelters, setShelters] = useState<Shelter[]>(FALLBACK_SHELTERS);

  const [supplies, setSupplies] = useState<SupplyItem[]>(INITIAL_SUPPLIES);
  const [members, setMembers] = useState<HouseholdMember[]>(INITIAL_MEMBERS);

  // Restore saved state from AsyncStorage
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed.language) setLanguage(parsed.language);
        if (parsed.supplies) setSupplies(parsed.supplies);
        if (parsed.members) setMembers(parsed.members);
      })
      .catch(() => {});
  }, []);

  // Persist user data
  useEffect(() => {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ language, supplies, members })).catch(() => {});
  }, [language, supplies, members]);

  const refreshAll = useCallback(async () => {
    const [dwd, haz, sh] = await Promise.all([
      fetchLiveDwdAlerts(),
      fetchLiveHazards(),
      fetchShelters(),
    ]);
    setLiveAlerts(dwd.alerts);
    setLiveSource(dwd.source);
    setHazards(haz);
    setShelters(sh);
  }, []);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const handleUpdateQty = (id: string, delta: number) => {
    setSupplies((prev) =>
      prev.map((item) => (item.id === id ? { ...item, have: Math.max(0, item.have + delta) } : item))
    );
  };

  const handleSetStatus = (id: string, status: CheckInStatus) => {
    setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, status } : m)));
  };

  const tabs: { id: TabId; label: string; icon: (active: boolean) => React.ReactNode }[] = [
    { id: 'alert', label: 'Alert', icon: (a) => <Bell size={20} color={a ? THEME.ink : THEME.inkMuted} strokeWidth={a ? 2.4 : 1.8} /> },
    { id: 'map', label: 'Map', icon: (a) => <MapPin size={20} color={a ? THEME.ink : THEME.inkMuted} strokeWidth={a ? 2.4 : 1.8} /> },
    { id: 'supplies', label: 'Supplies', icon: (a) => <Package size={20} color={a ? THEME.ink : THEME.inkMuted} strokeWidth={a ? 2.4 : 1.8} /> },
    { id: 'monitor', label: 'Monitor', icon: (a) => <Activity size={20} color={a ? THEME.ink : THEME.inkMuted} strokeWidth={a ? 2.4 : 1.8} /> },
    { id: 'family', label: 'Family', icon: (a) => <Users size={20} color={a ? THEME.ink : THEME.inkMuted} strokeWidth={a ? 2.4 : 1.8} /> },
  ];

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        <StatusBar style="dark" />

        {/* Editorial Top Header */}
        <View style={styles.header}>
          <View style={styles.brand}>
            <View style={styles.logoBox}>
              <ShieldAlert size={18} color="#FFFFFF" />
            </View>
            <View>
              <Text style={styles.brandTitle}>ClearAlert</Text>
              <Text style={styles.brandSub}>Paderborn, DE &bull; {liveAlerts.length} live alert{liveAlerts.length === 1 ? '' : 's'}</Text>
            </View>
          </View>

          <View style={styles.langPill}>
            {(['en', 'hi', 'de'] as Language[]).map((l) => {
              const active = language === l;
              return (
                <ScalePressable
                  key={l}
                  onPress={() => setLanguage(l)}
                  style={[styles.langBtn, active && styles.langBtnActive]}
                >
                  <Text style={[styles.langText, active && styles.langTextActive]}>
                    {l.toUpperCase()}
                  </Text>
                </ScalePressable>
              );
            })}
          </View>
        </View>

        {/* Active Screen */}
        <View style={styles.body}>
          {tab === 'alert' && (
            <AlertScreen
              language={language}
              mode={mode}
              onModeChange={setMode}
              liveAlerts={liveAlerts}
              liveSource={liveSource}
              onOpenMap={() => setTab('map')}
            />
          )}
          {tab === 'map' && <MapScreen shelters={shelters} />}
          {tab === 'supplies' && (
            <SuppliesScreen supplies={supplies} onUpdateQty={handleUpdateQty} />
          )}
          {tab === 'monitor' && <MonitorScreen data={hazards} onRefresh={refreshAll} />}
          {tab === 'family' && <FamilyScreen members={members} onSetStatus={handleSetStatus} />}
        </View>

        {/* Bottom Native Tab Bar */}
        <View style={styles.tabBar}>
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <ScalePressable key={t.id} onPress={() => setTab(t.id)} style={styles.tabItem}>
                {t.icon(active)}
                <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{t.label}</Text>
              </ScalePressable>
            );
          })}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: THEME.bg },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
    backgroundColor: THEME.bg,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoBox: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: THEME.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: { fontSize: 16, fontWeight: '800', color: THEME.ink, letterSpacing: -0.3 },
  brandSub: { fontSize: 11, color: THEME.inkMuted, fontWeight: '500' },
  langPill: {
    flexDirection: 'row',
    backgroundColor: THEME.surface,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: THEME.radiusPill,
    padding: 2,
  },
  langBtn: { paddingHorizontal: 9, paddingVertical: 5, borderRadius: THEME.radiusPill },
  langBtnActive: { backgroundColor: THEME.ink },
  langText: { fontSize: 11, fontWeight: '700', color: THEME.inkSecondary },
  langTextActive: { color: '#FFFFFF' },
  body: { flex: 1 },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: THEME.border,
    backgroundColor: THEME.surface,
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 4,
  },
  tabLabel: { fontSize: 10.5, fontWeight: '600', color: THEME.inkMuted },
  tabLabelActive: { color: THEME.ink, fontWeight: '800' },
});
