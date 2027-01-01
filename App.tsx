import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Bell, Package, Users } from 'lucide-react-native';
import {
  AlertMode,
  CachedAlertSnapshot,
  CheckInStatus,
  HouseholdMember,
  Language,
  LiveHazardData,
  Shelter,
  SupplyItem,
  TabId,
} from './src/lib/types';
import {
  fetchLiveDwdAlerts,
  fetchLiveHazards,
  fetchShelters,
  loadCachedAlerts,
  loadCachedHazards,
  loadCachedShelters,
} from './src/lib/api';
import { FALLBACK_SHELTERS, getLocalizedPlan, INITIAL_MEMBERS, INITIAL_SUPPLIES } from './src/data/presets';
import { COLORS, RADIUS, SPACE } from './src/lib/theme';
import { ScalePressable } from './src/components/ScalePressable';
import { NowScreen } from './src/components/NowScreen';
import { PrepareScreen } from './src/components/PrepareScreen';
import { FamilyScreen } from './src/components/FamilyScreen';
import { OfficialSheet } from './src/components/OfficialSheet';
import { AskVoiceSheet } from './src/components/AskVoiceSheet';
import { InAppMapSheet } from './src/components/InAppMapSheet';
import { AdvancedSensorsSheet } from './src/components/AdvancedSensorsSheet';
import { OfflineCardSheet } from './src/components/OfflineCardSheet';

const STATE_KEY = '@clearalert_state_v2';

export default function App() {
  const [tab, setTab] = useState<TabId>('now');
  const [language, setLanguage] = useState<Language>('en');
  const [mode, setMode] = useState<AlertMode>('live');
  const [familyCode] = useState('PB-4829');

  const [alertSnapshot, setAlertSnapshot] = useState<CachedAlertSnapshot>({
    source: 'DWD (BrightSky API)',
    location: 'Stadt Paderborn',
    fetchedAt: '',
    alerts: [],
  });
  const [offline, setOffline] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [hazards, setHazards] = useState<LiveHazardData | null>(null);
  const [shelters, setShelters] = useState<Shelter[]>(FALLBACK_SHELTERS);
  const [shelterSource, setShelterSource] = useState('Verified Paderborn directory');

  const [supplies, setSupplies] = useState<SupplyItem[]>(INITIAL_SUPPLIES);
  const [members, setMembers] = useState<HouseholdMember[]>(INITIAL_MEMBERS);

  // Sheet states (all stay inside the app)
  const [officialOpen, setOfficialOpen] = useState<{
    visible: boolean;
    summary: string;
    rawText: string;
    title: string;
    source: string;
    isTest: boolean;
  }>({ visible: false, summary: '', rawText: '', title: '', source: '', isTest: false });
  const [mapOpen, setMapOpen] = useState(false);
  const [sensorsOpen, setSensorsOpen] = useState(false);
  const [offlineCardOpen, setOfflineCardOpen] = useState(false);
  const [askOpen, setAskOpen] = useState<{ visible: boolean; title: string; rawText: string }>({
    visible: false,
    title: '',
    rawText: '',
  });

  // Paint cached data immediately, then refresh in background
  const refreshAll = useCallback(async () => {
    setRefreshing(true);
    const [dwdRes, hazRes, shRes] = await Promise.all([
      fetchLiveDwdAlerts(),
      fetchLiveHazards(),
      fetchShelters(),
    ]);
    setAlertSnapshot(dwdRes.snapshot);
    setOffline(dwdRes.offline);
    if (hazRes.data) setHazards(hazRes.data);
    setShelters(shRes.shelters);
    setShelterSource(shRes.source);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    (async () => {
      const [savedRaw, cachedAlerts, cachedHaz, cachedSh] = await Promise.all([
        AsyncStorage.getItem(STATE_KEY).catch(() => null),
        loadCachedAlerts(),
        loadCachedHazards(),
        loadCachedShelters(),
      ]);
      if (savedRaw) {
        try {
          const parsed = JSON.parse(savedRaw);
          if (parsed.language) setLanguage(parsed.language);
          if (parsed.supplies) setSupplies(parsed.supplies);
          if (parsed.members) setMembers(parsed.members);
        } catch {
          // ignore malformed saved state
        }
      }
      if (cachedAlerts) setAlertSnapshot(cachedAlerts);
      if (cachedHaz) setHazards(cachedHaz);
      if (cachedSh) {
        setShelters(cachedSh.shelters);
        setShelterSource(cachedSh.source);
      }
      refreshAll();
    })();
  }, [refreshAll]);

  useEffect(() => {
    AsyncStorage.setItem(STATE_KEY, JSON.stringify({ language, supplies, members })).catch(() => {});
  }, [language, supplies, members]);

  const currentPlan = useMemo(
    () => getLocalizedPlan(mode, language, alertSnapshot.alerts[0] || null),
    [mode, language, alertSnapshot.alerts]
  );

  const handleUpdateQty = (id: string, delta: number) => {
    setSupplies((prev) =>
      prev.map((item) => (item.id === id ? { ...item, have: Math.max(0, item.have + delta) } : item))
    );
  };

  const handleSetStatus = (id: string, status: CheckInStatus) => {
    setMembers((prev) =>
      prev.map((m) => (m.id === id ? { ...m, status, updatedAt: new Date().toISOString() } : m))
    );
  };

  const tabs: { id: TabId; label: string; icon: (active: boolean) => React.ReactNode }[] = [
    { id: 'now', label: 'Now', icon: (a) => <Bell size={20} color={a ? COLORS.ink : COLORS.inkMuted} strokeWidth={a ? 2.25 : 1.9} /> },
    { id: 'prepare', label: 'Prepare', icon: (a) => <Package size={20} color={a ? COLORS.ink : COLORS.inkMuted} strokeWidth={a ? 2.25 : 1.9} /> },
    { id: 'family', label: 'Family', icon: (a) => <Users size={20} color={a ? COLORS.ink : COLORS.inkMuted} strokeWidth={a ? 2.25 : 1.9} /> },
  ];

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        <StatusBar style="dark" />

        {/* Calm minimal header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>ClearAlert</Text>
            <Text style={styles.city}>Paderborn</Text>
          </View>

          <View style={styles.langSwitch}>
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

        <View style={styles.body}>
          {tab === 'now' && (
            <NowScreen
              language={language}
              mode={mode}
              onModeChange={setMode}
              alertSnapshot={alertSnapshot}
              offline={offline}
              refreshing={refreshing}
              onRefresh={refreshAll}
              onOpenOfficial={(summary, rawText, title, source, isTest) =>
                setOfficialOpen({ visible: true, summary, rawText, title, source, isTest })
              }
              onOpenMap={() => setMapOpen(true)}
              onOpenAsk={(title, rawText) => setAskOpen({ visible: true, title, rawText })}
              onOpenSensors={() => setSensorsOpen(true)}
            />
          )}
          {tab === 'prepare' && (
            <PrepareScreen
              supplies={supplies}
              householdCount={members.length}
              language={language}
              onUpdateQty={handleUpdateQty}
              onOpenOfflineCard={() => setOfflineCardOpen(true)}
            />
          )}
          {tab === 'family' && (
            <FamilyScreen
              members={members}
              familyCode={familyCode}
              onSetStatus={handleSetStatus}
            />
          )}
        </View>

        {/* Clean 3-tab bar */}
        <View style={styles.tabBar}>
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <ScalePressable
                key={t.id}
                onPress={() => setTab(t.id)}
                style={styles.tabItem}
                haptic={false}
              >
                {t.icon(active)}
                <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{t.label}</Text>
              </ScalePressable>
            );
          })}
        </View>

        <OfficialSheet
          visible={officialOpen.visible}
          onClose={() => setOfficialOpen((s) => ({ ...s, visible: false }))}
          summary={officialOpen.summary}
          officialText={officialOpen.rawText}
          title={officialOpen.title}
          source={officialOpen.source}
          isTest={officialOpen.isTest}
          fetchedAt={alertSnapshot.fetchedAt}
        />

        <InAppMapSheet
          visible={mapOpen}
          onClose={() => setMapOpen(false)}
          shelters={shelters}
          source={shelterSource}
        />

        <AskVoiceSheet
          visible={askOpen.visible}
          onClose={() => setAskOpen((s) => ({ ...s, visible: false }))}
          title={askOpen.title}
          officialText={askOpen.rawText}
          household={members}
          language={language}
        />

        <AdvancedSensorsSheet
          visible={sensorsOpen}
          onClose={() => setSensorsOpen(false)}
          data={hazards}
          onRefresh={refreshAll}
          loading={refreshing}
        />

        <OfflineCardSheet
          visible={offlineCardOpen}
          onClose={() => setOfflineCardOpen(false)}
          headline={currentPlan.headline}
          steps={currentPlan.steps}
          members={members}
          savedAt={alertSnapshot.fetchedAt}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.canvas },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACE.xl,
    paddingVertical: SPACE.md,
    backgroundColor: COLORS.canvas,
  },
  brand: { fontSize: 18, fontWeight: '800', color: COLORS.ink, letterSpacing: -0.4 },
  city: { fontSize: 12.5, fontWeight: '500', color: COLORS.inkMuted, marginTop: 1 },
  langSwitch: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADIUS.pill,
    padding: 3,
  },
  langBtn: {
    minWidth: 36,
    minHeight: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 8,
  },
  langBtnActive: { backgroundColor: COLORS.surface },
  langText: { fontSize: 11.5, fontWeight: '700', color: COLORS.inkMuted },
  langTextActive: { color: COLORS.ink },
  body: { flex: 1 },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
    backgroundColor: COLORS.surface,
    paddingVertical: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    minHeight: 48,
  },
  tabLabel: { fontSize: 11.5, fontWeight: '600', color: COLORS.inkMuted },
  tabLabelActive: { color: COLORS.ink, fontWeight: '700' },
});
