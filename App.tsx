import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Platform, StyleSheet, Text, useColorScheme, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Bell, BookOpen, Package, Settings, User, Users } from 'lucide-react-native';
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
  getApiBase,
  loadCachedAlerts,
  loadCachedHazards,
  loadCachedShelters,
} from './src/lib/api';
import { getLocalizedPlan, INITIAL_MEMBERS, INITIAL_SUPPLIES, REGION_PRESETS, RegionPreset } from './src/data/presets';
import { COPY } from './src/lib/i18n';
import { AppearancePref, RADIUS, resolvePalette, SPACE, ThemeProvider } from './src/lib/theme';
import { TourTarget, TourTargetProvider } from './src/lib/tourContext';
import { detectGpsRegion } from './src/lib/geo';
import { supabase } from './src/lib/supabase';
import { ScalePressable } from './src/components/ScalePressable';
import { LaunchSplashOverlay } from './src/components/LaunchSplashOverlay';
import { WelcomeScreen } from './src/components/WelcomeScreen';
import { SettingsSheet } from './src/components/SettingsSheet';
import { AuthSheet, MobileAuthUser } from './src/components/AuthSheet';
import { TutorialSheet } from './src/components/TutorialSheet';
import { NowScreen } from './src/components/NowScreen';
import { PrepareScreen } from './src/components/PrepareScreen';
import { GuidesScreen } from './src/components/GuidesScreen';
import { FamilyScreen } from './src/components/FamilyScreen';
import { OfficialSheet } from './src/components/OfficialSheet';
import { AskVoiceSheet } from './src/components/AskVoiceSheet';
import { InAppMapSheet } from './src/components/InAppMapSheet';
import { AdvancedSensorsSheet } from './src/components/AdvancedSensorsSheet';
import { OfflineCardSheet } from './src/components/OfflineCardSheet';

const STATE_KEY = '@clearalert_state_v3';

export default function App() {
  const systemScheme = useColorScheme();
  const [appearance, setAppearance] = useState<AppearancePref>('system');
  const [splashVisible, setSplashVisible] = useState(true);
  const [showWelcome, setShowWelcome] = useState(true);
  const [hydrated, setHydrated] = useState(false);

  const [tab, setTab] = useState<TabId>('now');
  const [language, setLanguage] = useState<Language>('en');
  const [regionId, setRegionId] = useState<string>('us-la');
  const [customRegion, setCustomRegion] = useState<RegionPreset | null>(null);
  const [mode, setMode] = useState<AlertMode>('live');
  const [familyCode, setFamilyCode] = useState('CA-4829');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<MobileAuthUser | null>(null);
  const [syncStatus, setSyncStatus] = useState('Local device copy');
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [tutorialSeen, setTutorialSeen] = useState(false);

  const region = useMemo(
    () =>
      regionId === 'gps-current' && customRegion
        ? customRegion
        : REGION_PRESETS.find((r) => r.id === regionId) || REGION_PRESETS[0],
    [regionId, customRegion]
  );

  const [alertSnapshot, setAlertSnapshot] = useState<CachedAlertSnapshot>({
    source: 'US National Weather Service',
    location: 'Los Angeles, US',
    fetchedAt: '',
    alerts: [],
  });
  const [offline, setOffline] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [hazards, setHazards] = useState<LiveHazardData | null>(null);
  const [shelters, setShelters] = useState<Shelter[]>([]);
  const [shelterSource, setShelterSource] = useState('Searching nearby verified facilities...');

  const [supplies, setSupplies] = useState<SupplyItem[]>(INITIAL_SUPPLIES);
  const [members, setMembers] = useState<HouseholdMember[]>(INITIAL_MEMBERS);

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

  const palette = useMemo(
    () => resolvePalette(appearance, systemScheme),
    [appearance, systemScheme]
  );
  const t = COPY[language];

  const refreshAll = useCallback(async (targetRegion = region) => {
    setRefreshing(true);
    const [dwdRes, hazRes, shRes] = await Promise.all([
      fetchLiveDwdAlerts(targetRegion),
      fetchLiveHazards(targetRegion),
      fetchShelters(targetRegion),
    ]);
    setAlertSnapshot(dwdRes.snapshot);
    setOffline(dwdRes.offline);
    if (hazRes.data) setHazards(hazRes.data);
    setShelters(shRes.shelters);
    setShelterSource(shRes.source);
    setRefreshing(false);
  }, [region]);

  const handleRegionChange = useCallback(
    (nextId: string) => {
      setRegionId(nextId);
      const next = REGION_PRESETS.find((r) => r.id === nextId) || REGION_PRESETS[0];
      refreshAll(next);
    },
    [refreshAll]
  );

  const handleGpsRegion = useCallback(
    (detected: RegionPreset) => {
      setCustomRegion(detected);
      setRegionId(detected.id);
      refreshAll(detected);
    },
    [refreshAll]
  );

  const didBootRef = useRef(false);

  useEffect(() => {
    if (didBootRef.current) return;
    didBootRef.current = true;
    (async () => {
      let initialRegion = REGION_PRESETS[0];
      const [savedRaw, cachedAlerts, cachedHaz] = await Promise.all([
        AsyncStorage.getItem(STATE_KEY).catch(() => null),
        loadCachedAlerts(),
        loadCachedHazards(),
      ]);
      if (savedRaw) {
        try {
          const parsed = JSON.parse(savedRaw);
          if (parsed.language) setLanguage(parsed.language);
          if (parsed.regionId) {
            setRegionId(parsed.regionId);
            if (parsed.regionId === 'gps-current' && parsed.customRegion) {
              initialRegion = parsed.customRegion;
            } else {
              initialRegion = REGION_PRESETS.find((r) => r.id === parsed.regionId) || REGION_PRESETS[0];
            }
          }
          if (parsed.customRegion) setCustomRegion(parsed.customRegion);
          if (parsed.appearance) setAppearance(parsed.appearance);
          if (parsed.supplies) setSupplies(parsed.supplies);
          if (parsed.members) setMembers(parsed.members);
          if (parsed.onboarded) setShowWelcome(false);
        } catch {
          // ignore
        }
      }
      const [storedToken, storedTour] = await Promise.all([
        AsyncStorage.getItem('@clearalert_auth_token').catch(() => null),
        AsyncStorage.getItem('@clearalert_tutorial_seen_v1').catch(() => null),
      ]);
      if (storedTour === '1') setTutorialSeen(true);
      if (storedToken) {
        setAuthToken(storedToken);
        fetch(`${getApiBase()}/api/auth/me`, {
          headers: { Authorization: `Bearer ${storedToken}` },
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => {
            if (d?.user) {
              setAuthUser(d.user);
              if (d.user.familyCode) setFamilyCode(d.user.familyCode);
              setSyncStatus('Synced with account');
            }
          })
          .catch(() => setSyncStatus('Offline: using local copy'));
      }
      if (supabase) {
        supabase.auth.onAuthStateChange((_event, session) => {
          if (session?.user) {
            const u = session.user;
            setAuthUser({
              id: u.id,
              email: u.email || '',
              displayName: String(
                u.user_metadata?.full_name || u.user_metadata?.name || u.email?.split('@')[0] || 'User'
              ),
              familyCode: 'CA-4829',
            });
            setSyncStatus('Signed in with Google');
          }
        });
      }
      if (cachedAlerts) setAlertSnapshot(cachedAlerts);
      if (cachedHaz) setHazards(cachedHaz);
      const cachedSh = await loadCachedShelters(initialRegion.lat, initialRegion.lon);
      if (cachedSh) {
        setShelters(cachedSh.shelters);
        setShelterSource(cachedSh.source);
      }
      setHydrated(true);
      refreshAll(initialRegion);
    })();
    // Boot once on mount: never re-run when refreshAll/region changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(
      STATE_KEY,
      JSON.stringify({ language, regionId, customRegion, appearance, supplies, members, onboarded: !showWelcome })
    ).catch(() => {});
  }, [language, regionId, customRegion, appearance, supplies, members, showWelcome, hydrated]);

  // Ask for live foreground location permission once when entering the app (so news & alerts match the user's region)
  useEffect(() => {
    if (!hydrated || showWelcome || Platform.OS === 'web') return;
    let active = true;
    AsyncStorage.getItem('@clearalert_gps_asked_v1')
      .then((asked) => {
        if (asked === '1' || !active) return;
        AsyncStorage.setItem('@clearalert_gps_asked_v1', '1').catch(() => {});
        detectGpsRegion().then((res) => {
          if (active && res.ok) {
            setCustomRegion(res.region);
            setRegionId(res.region.id);
            refreshAll(res.region);
          }
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [hydrated, showWelcome, refreshAll]);

  useEffect(() => {
    if (!hydrated || !authToken || !authUser) return;
    const timer = setTimeout(() => {
      fetch(`${getApiBase()}/api/account/sync`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ language, supplies }),
      })
        .then((r) => {
          if (r.ok) {
            setSyncStatus(`Synced ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
          }
        })
        .catch(() => setSyncStatus('Sync pending (offline)'));
    }, 900);
    return () => clearTimeout(timer);
  }, [hydrated, authToken, authUser, language, supplies]);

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

  const handleAddMember = (name: string, age: number, note: string) => {
    setMembers((prev) => [
      ...prev,
      {
        id: `m-${Date.now()}`,
        name,
        role: 'adult',
        age,
        note,
        status: 'pending',
        updatedAt: new Date().toISOString(),
      },
    ]);
  };

  const tabs: { id: TabId; label: string; icon: (active: boolean) => React.ReactNode }[] = [
    {
      id: 'now',
      label: t.tabs.now,
      icon: (a) => <Bell size={20} color={a ? palette.blue : palette.labelTertiary} strokeWidth={a ? 2.3 : 1.9} />,
    },
    {
      id: 'prepare',
      label: t.tabs.prepare,
      icon: (a) => <Package size={20} color={a ? palette.blue : palette.labelTertiary} strokeWidth={a ? 2.3 : 1.9} />,
    },
    {
      id: 'guides',
      label: 'Guides',
      icon: (a) => <BookOpen size={20} color={a ? palette.blue : palette.labelTertiary} strokeWidth={a ? 2.3 : 1.9} />,
    },
    {
      id: 'family',
      label: t.tabs.family,
      icon: (a) => <Users size={20} color={a ? palette.blue : palette.labelTertiary} strokeWidth={a ? 2.3 : 1.9} />,
    },
  ];

  const themeCtx = useMemo(
    () => ({ palette, preference: appearance, setPreference: setAppearance }),
    [palette, appearance]
  );

  const mainContent = showWelcome ? (
    <>
      <StatusBar style={splashVisible ? 'light' : palette.mode === 'dark' ? 'light' : 'dark'} />
      <WelcomeScreen
        language={language}
        onLanguageChange={setLanguage}
        onContinue={() => {
          setShowWelcome(false);
          if (!tutorialSeen) setTutorialOpen(true);
        }}
      />
    </>
  ) : (
    <SafeAreaView style={[styles.root, { backgroundColor: palette.bg }]} edges={['top']}>
      <StatusBar style={splashVisible ? 'light' : palette.mode === 'dark' ? 'light' : 'dark'} />

          {/* Clean Apple navigation header */}
          <View style={styles.header}>
            <ScalePressable onPress={() => setSettingsOpen(true)} haptic={false}>
              <Text style={[styles.brand, { color: palette.label }]}>{t.brand}</Text>
              <Text style={[styles.city, { color: palette.labelSecondary }]}>{region.shortName}</Text>
            </ScalePressable>

            <View style={styles.headerRight}>
              <TourTarget id="header-lang">
                <View style={[styles.langSwitch, { backgroundColor: palette.fill }]}>
                  {(['en', 'hi', 'de'] as Language[]).map((l) => {
                    const active = language === l;
                    return (
                      <ScalePressable
                        key={l}
                        onPress={() => setLanguage(l)}
                        style={[
                          styles.langBtn,
                          active && { backgroundColor: palette.surface },
                        ]}
                      >
                        <Text
                          style={[
                            styles.langText,
                            { color: active ? palette.label : palette.labelSecondary },
                          ]}
                        >
                          {l.toUpperCase()}
                        </Text>
                      </ScalePressable>
                    );
                  })}
                </View>
              </TourTarget>

              <TourTarget id="header-account">
                <ScalePressable
                  onPress={() => setAuthOpen(true)}
                  style={[styles.settingsBtn, { backgroundColor: palette.surface }]}
                  accessibilityLabel="Open account"
                >
                  <User size={18} color={authUser ? palette.green : palette.label} strokeWidth={2} />
                </ScalePressable>
              </TourTarget>

              <TourTarget id="header-settings">
                <ScalePressable
                  onPress={() => setSettingsOpen(true)}
                  style={[styles.settingsBtn, { backgroundColor: palette.surface }]}
                  accessibilityLabel="Open settings"
                >
                  <Settings size={18} color={palette.label} strokeWidth={2} />
                </ScalePressable>
              </TourTarget>
            </View>
          </View>

          <View style={styles.body}>
            {tab === 'now' && (
              <NowScreen
                language={language}
                mode={mode}
                onModeChange={setMode}
                alertSnapshot={alertSnapshot}
                hazards={hazards}
                region={region}
                offline={offline}
                refreshing={refreshing}
                onRefresh={() => refreshAll(region)}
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
            {tab === 'guides' && <GuidesScreen language={language} />}
            {tab === 'family' && (
              <FamilyScreen
                members={members}
                familyCode={familyCode}
                language={language}
                onSetStatus={handleSetStatus}
                onAddMember={handleAddMember}
                onSyncMembers={(nextMembers) => setMembers(nextMembers)}
              />
            )}
          </View>

          {/* Liquid Glass Floating Tab Bar (navigation chrome only, per Apple HIG) */}
          <View style={styles.floatingTabWrap}>
            {Platform.OS === 'web' ? (
              <View
                style={[
                  styles.glassBar,
                  {
                    backgroundColor: palette.glassBg,
                    borderColor: palette.glassBorder,
                    // @ts-ignore web blur enhancement
                    backdropFilter: 'blur(22px) saturate(180%)',
                  },
                ]}
              >
                {tabs.map((item) => {
                  const active = tab === item.id;
                  return (
                    <ScalePressable
                      key={item.id}
                      onPress={() => setTab(item.id)}
                      style={styles.tabItem}
                      haptic={false}
                    >
                      {item.icon(active)}
                      <Text
                        style={[
                          styles.tabLabel,
                          { color: active ? palette.blue : palette.labelTertiary, fontWeight: active ? '700' : '500' },
                        ]}
                      >
                        {item.label}
                      </Text>
                    </ScalePressable>
                  );
                })}
              </View>
            ) : (
              <BlurView
                intensity={70}
                tint={palette.mode === 'dark' ? 'dark' : 'light'}
                style={[styles.glassBar, { borderColor: palette.glassBorder, overflow: 'hidden' }]}
              >
                {tabs.map((item) => {
                  const active = tab === item.id;
                  return (
                    <ScalePressable
                      key={item.id}
                      onPress={() => setTab(item.id)}
                      style={styles.tabItem}
                      haptic={false}
                    >
                      {item.icon(active)}
                      <Text
                        style={[
                          styles.tabLabel,
                          { color: active ? palette.blue : palette.labelTertiary, fontWeight: active ? '700' : '500' },
                        ]}
                      >
                        {item.label}
                      </Text>
                    </ScalePressable>
                  );
                })}
              </BlurView>
            )}
          </View>

          <SettingsSheet
            visible={settingsOpen}
            onClose={() => setSettingsOpen(false)}
            language={language}
            onLanguageChange={setLanguage}
            regionId={regionId}
            customRegion={customRegion}
            onRegionChange={handleRegionChange}
            onGpsRegionDetected={handleGpsRegion}
            onShowWelcome={() => setShowWelcome(true)}
            onShowTutorial={() => setTutorialOpen(true)}
            authUser={authUser}
            onOpenAuth={() => setAuthOpen(true)}
          />

          <AuthSheet
            visible={authOpen}
            onClose={() => setAuthOpen(false)}
            user={authUser}
            syncStatus={syncStatus}
            onAuthSuccess={(token, user) => {
              AsyncStorage.setItem('@clearalert_auth_token', token).catch(() => {});
              setAuthToken(token);
              setAuthUser(user);
              if (user.familyCode) setFamilyCode(user.familyCode);
              setSyncStatus('Synced with account');
            }}
            onSignOut={() => {
              AsyncStorage.removeItem('@clearalert_auth_token').catch(() => {});
              setAuthToken(null);
              setAuthUser(null);
              setSyncStatus('Signed out (local copy)');
            }}
          />

          <TutorialSheet
            visible={tutorialOpen}
            activeTab={tab}
            onSelectTab={setTab}
            onClose={() => {
              setTutorialOpen(false);
              setTutorialSeen(true);
              AsyncStorage.setItem('@clearalert_tutorial_seen_v1', '1').catch(() => {});
            }}
          />

          <OfficialSheet
            visible={officialOpen.visible}
            onClose={() => setOfficialOpen((s) => ({ ...s, visible: false }))}
            summary={officialOpen.summary}
            officialText={officialOpen.rawText}
            title={officialOpen.title}
            source={officialOpen.source}
            isTest={officialOpen.isTest}
            fetchedAt={alertSnapshot.fetchedAt}
            language={language}
          />

          <InAppMapSheet
            visible={mapOpen}
            onClose={() => setMapOpen(false)}
            shelters={shelters}
            source={shelterSource}
            language={language}
            centerLat={region.lat}
            centerLon={region.lon}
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
            onRefresh={() => refreshAll(region)}
            loading={refreshing}
            language={language}
            regionName={region.shortName}
            countryCode={region.countryCode}
          />

          <OfflineCardSheet
            visible={offlineCardOpen}
            onClose={() => setOfflineCardOpen(false)}
            headline={currentPlan.headline}
            steps={currentPlan.steps}
            members={members}
            savedAt={alertSnapshot.fetchedAt}
            language={language}
          />
        </SafeAreaView>
  );

  return (
    <ThemeProvider value={themeCtx}>
      <TourTargetProvider>
        <SafeAreaProvider>
          {mainContent}
          {splashVisible && <LaunchSplashOverlay onFinish={() => setSplashVisible(false)} />}
        </SafeAreaProvider>
      </TourTargetProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.md,
  },
  brand: { fontSize: 20, fontWeight: '700', letterSpacing: -0.4 },
  city: { fontSize: 12.5, fontWeight: '500', marginTop: 1 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  langSwitch: {
    flexDirection: 'row',
    borderRadius: RADIUS.pill,
    padding: 3,
  },
  langBtn: {
    minWidth: 34,
    minHeight: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 7,
  },
  langText: { fontSize: 11, fontWeight: '700' },
  settingsBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1 },
  floatingTabWrap: {
    position: 'absolute',
    left: SPACE.xl,
    right: SPACE.xl,
    bottom: 16,
  },
  glassBar: {
    flexDirection: 'row',
    borderRadius: 30,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 8,
    paddingHorizontal: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 6,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    minHeight: 46,
  },
  tabLabel: { fontSize: 11 },
});
