import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Modal, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import * as Location from 'expo-location';
import {
  AlertTriangle,
  ArrowUp,
  Building2,
  CornerUpLeft,
  CornerUpRight,
  ExternalLink,
  Flame,
  LocateFixed,
  Navigation,
  Shield,
  X,
} from 'lucide-react-native';
import { Language, Shelter } from '../lib/types';
import { COPY } from '../lib/i18n';
import { PADERBORN } from '../data/presets';
import { getApiBase } from '../lib/api';
import { decodePolyline } from '../lib/polyline';
import { RADIUS, SPACE, usePalette } from '../lib/theme';
import { ScalePressable } from './ScalePressable';
import { RouteStepInfo } from './ui/TurnByTurnRouteCard';

interface InAppMapSheetProps {
  visible: boolean;
  onClose: () => void;
  shelters: Shelter[];
  source: string;
  language: Language;
  hazardNote?: string;
  centerLat?: number;
  centerLon?: number;
}

// Full-screen interactive map with live GPS location tracking, Google Routes API
// turn-by-turn navigation, and clear hazard/avoidance zone overlay.
export const InAppMapSheet: React.FC<InAppMapSheetProps> = ({
  visible,
  onClose,
  shelters,
  source,
  language,
  hazardNote = 'Avoid basements, underpasses, and low streets.',
  centerLat = PADERBORN.lat,
  centerLon = PADERBORN.lon,
}) => {
  const c = usePalette();
  const t = COPY[language];
  const isDark = c.mode === 'dark';

  const [userPos, setUserPos] = useState<{ lat: number; lon: number; live: boolean }>({
    lat: centerLat,
    lon: centerLon,
    live: false,
  });

  useEffect(() => {
    setUserPos((prev) => (prev.live ? prev : { lat: centerLat, lon: centerLon, live: false }));
  }, [centerLat, centerLon]);
  const [liveShelters, setLiveShelters] = useState<Shelter[] | null>(null);
  const activeShelterList = liveShelters ?? shelters;
  const lastFetchedGpsRef = useRef<string>('');
  const [selected, setSelected] = useState<Shelter | null>(activeShelterList[0] || null);
  const [navigating, setNavigating] = useState(false);
  const [showList, setShowList] = useState(false);
  const [routeInfo, setRouteInfo] = useState<{
    distanceKm: number;
    durationMin: number;
    source: string;
    encodedPolyline?: string | null;
    geoCoords?: [number, number][] | null;
    steps?: RouteStepInfo[];
  } | null>(null);
  const watchSubRef = useRef<Location.LocationSubscription | null>(null);

  const activeShelter = selected || activeShelterList[0] || null;

  // Keep selected shelter synced whenever the user switches regions/cities or GPS reloads shelters
  useEffect(() => {
    setSelected(activeShelterList[0] || null);
    setRouteInfo(null);
    setNavigating(false);
  }, [activeShelterList]);

  useEffect(() => {
    setLiveShelters(null);
    lastFetchedGpsRef.current = '';
  }, [centerLat, centerLon]);

  const openInGoogleMaps = (target: Shelter | null) => {
    if (!target) return;
    const url = `https://www.google.com/maps/dir/?api=1&origin=${userPos.lat},${userPos.lon}&destination=${target.lat},${target.lon}&travelmode=walking`;
    Linking.openURL(url).catch(() => {});
  };

  // Always request live high-accuracy GPS position when map opens and track movement
  useEffect(() => {
    let mounted = true;
    if (!visible) {
      watchSubRef.current?.remove();
      watchSubRef.current = null;
      return;
    }

    const fetchSheltersNearGps = async (lat: number, lon: number) => {
      const key = `${lat.toFixed(3)},${lon.toFixed(3)}`;
      if (lastFetchedGpsRef.current === key) return;
      lastFetchedGpsRef.current = key;
      try {
        const resp = await fetch(`${getApiBase()}/api/shelters?lat=${lat}&lon=${lon}`);
        if (!resp.ok) return;
        const data = await resp.json();
        if (mounted && Array.isArray(data?.shelters) && data.shelters.length > 0) {
          setLiveShelters(data.shelters);
        }
      } catch {
        // Keep current shelters list if offline
      }
    };

    const distKm = (aLat: number, aLon: number, bLat: number, bLon: number) => {
      const dLat = ((bLat - aLat) * Math.PI) / 180;
      const dLon = ((bLon - aLon) * Math.PI) / 180;
      const x =
        Math.sin(dLat / 2) ** 2 +
        Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
      return 6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
    };

    (async () => {
      try {
        const perm = await Location.requestForegroundPermissionsAsync();
        if (perm.status !== 'granted' || !mounted) return;
        const current = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });
        if (mounted) {
          const lat = current.coords.latitude;
          const lon = current.coords.longitude;
          setUserPos({ lat, lon, live: true });
          if (distKm(lat, lon, centerLat, centerLon) > 0.5) {
            fetchSheltersNearGps(lat, lon);
          }
        }
        watchSubRef.current = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            distanceInterval: 15,
            timeInterval: 5000,
          },
          (loc) => {
            if (mounted) {
              setUserPos({
                lat: loc.coords.latitude,
                lon: loc.coords.longitude,
                live: true,
              });
            }
          }
        );
      } catch {
        // Keep fallback anchor cleanly if GPS unavailable
      }
    })();

    return () => {
      mounted = false;
      watchSubRef.current?.remove();
      watchSubRef.current = null;
    };
  }, [visible, centerLat, centerLon]);

  const computeRoute = async (s: Shelter, origin = userPos) => {
    setRouteInfo({ distanceKm: s.distanceKm, durationMin: s.etaMinWalk, source: 'Finding street route...' });

    // 1. Try local/hosted Express server (Google Routes API) with a short timeout
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 2800);
      const resp = await fetch(`${getApiBase()}/api/route`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          originLat: origin.lat,
          originLon: origin.lon,
          destLat: s.lat,
          destLon: s.lon,
          mode: 'WALK',
        }),
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (resp.ok) {
        const data = await resp.json();
        if (data.encodedPolyline) {
          setRouteInfo({
            distanceKm: data.distanceKm,
            durationMin: data.durationMin,
            source: data.source || 'Google Routes API',
            encodedPolyline: data.encodedPolyline,
            geoCoords: null,
            steps: Array.isArray(data.steps) ? data.steps : [],
          });
          return;
        }
      }
    } catch {
      // fall through directly to public HTTPS OSRM street routing (works on any phone/cellular!)
    }

    // 2. Direct HTTPS OSRM street routing fallback (zero API key, full turn-by-turn geometry!)
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 6000);
      const osrmUrl = `https://router.project-osrm.org/route/v1/foot/${origin.lon},${origin.lat};${s.lon},${s.lat}?overview=full&geometries=geojson&steps=true`;
      const resp = await fetch(osrmUrl, { signal: ctrl.signal });
      clearTimeout(timer);
      if (resp.ok) {
        const data = await resp.json();
        const rt = data.routes?.[0];
        const coords: [number, number][] = (rt?.geometry?.coordinates || []).map(
          ([lon, lat]: [number, number]) => [lat, lon]
        );
        if (coords.length >= 2) {
          const steps: RouteStepInfo[] = (rt?.legs?.[0]?.steps || []).slice(0, 6).map((st: any) => {
            const mod = String(st.maneuver?.modifier || '').toUpperCase();
            const type = String(st.maneuver?.type || '').toUpperCase();
            const maneuver = mod.includes('LEFT') ? 'LEFT' : mod.includes('RIGHT') ? 'RIGHT' : 'STRAIGHT';
            const verb = type === 'DEPART' ? 'Start on' : type === 'ARRIVE' ? 'Arrive at' : `Turn ${mod.toLowerCase() || 'ahead'} on`;
            return {
              distanceMeters: Math.round(st.distance || 0),
              maneuver,
              instructions: st.name ? `${verb} ${st.name}` : verb.replace(/ on$/, ''),
            };
          });
          setRouteInfo({
            distanceKm: Number(((rt.distance || 0) / 1000).toFixed(2)),
            durationMin: Math.max(1, Math.round((rt.duration || 60) / 60)),
            source: 'OpenStreetMap Routing (OSRM)',
            encodedPolyline: null,
            geoCoords: coords,
            steps,
          });
          return;
        }
      }
    } catch {
      // final distance estimate fallback below
    }

    setRouteInfo({ distanceKm: s.distanceKm, durationMin: s.etaMinWalk, source: 'Direct estimate' });
  };

  const selectShelter = (s: Shelter) => {
    setSelected(s);
    setShowList(false);
    computeRoute(s);
  };

  useEffect(() => {
    if (visible && activeShelter) {
      computeRoute(activeShelter, userPos);
    }
  }, [visible, activeShelter?.id, userPos.live, Math.round(userPos.lat * 2000), Math.round(userPos.lon * 2000)]);

  const routeCoords = useMemo(() => {
    if (routeInfo?.geoCoords && routeInfo.geoCoords.length >= 2) {
      return routeInfo.geoCoords;
    }
    if (routeInfo?.encodedPolyline) {
      const pts = decodePolyline(routeInfo.encodedPolyline);
      if (pts.length >= 2) return pts.map((p) => [p.lat, p.lon]);
    }
    if (activeShelter) {
      return [
        [userPos.lat, userPos.lon],
        [activeShelter.lat, activeShelter.lon],
      ];
    }
    return [[userPos.lat, userPos.lon]];
  }, [routeInfo?.geoCoords, routeInfo?.encodedPolyline, userPos.lat, userPos.lon, activeShelter?.lat, activeShelter?.lon]);

  const mapHtml = useMemo(() => {
    const pinsJson = JSON.stringify(
      activeShelterList.map((s) => ({
        id: s.id,
        name: s.name,
        lat: s.lat,
        lon: s.lon,
        type: s.type,
        selected: s.id === activeShelter?.id,
      }))
    );
    const polyJson = JSON.stringify(routeCoords);
    const tileUrl = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
    const tileFilter = isDark
      ? 'grayscale(100%) invert(92%) contrast(0.92) brightness(0.9)'
      : 'grayscale(100%) contrast(1.02) brightness(1.04)';
    const routeColor = isDark ? '#FFFFFF' : '#111113';

    return `<!doctype html>
<html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"/>
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<style>
  html,body,#map{margin:0;padding:0;height:100%;width:100%;background:${isDark ? '#111' : '#F2F2F7'};font-family:-apple-system,system-ui,sans-serif;}
  .leaflet-tile-pane{filter:${tileFilter};}
  .leaflet-control-attribution{font-size:9px;opacity:0.55;}
  .leaflet-control-zoom{display:none;}
</style>
</head><body><div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
const map = L.map('map', { zoomControl: false, attributionControl: true }).setView([${userPos.lat}, ${userPos.lon}], ${navigating ? 16 : 15});
L.tileLayer('${tileUrl}', { maxZoom: 19, attribution: 'OpenStreetMap' }).addTo(map);
// Official geometry only: never render synthetic circles around the user's position.
const routePts = ${polyJson};
if (routePts.length >= 2) {
  const line = L.polyline(routePts, { color: '${routeColor}', weight: 6, opacity: 0.94, lineCap: 'round', lineJoin: 'round' }).addTo(map);
  map.fitBounds(line.getBounds(), { paddingTopLeft: [48, 120], paddingBottomRight: [48, 260] });
}
// Live user location pulse halo + blue dot
L.circleMarker([${userPos.lat}, ${userPos.lon}], {
  radius: 16, color: '#007AFF', weight: 0, fillColor: '#007AFF', fillOpacity: 0.18
}).addTo(map);
L.circleMarker([${userPos.lat}, ${userPos.lon}], {
  radius: 8.5, color: '#FFFFFF', weight: 3, fillColor: '#007AFF', fillOpacity: 1
}).addTo(map).bindPopup('${userPos.live ? 'Your live GPS location' : 'Selected area center'}');
const pins = ${pinsJson};
pins.forEach(p => {
  const fill = p.selected ? '${routeColor}' : (p.type === 'hospital' ? '#007AFF' : p.type === 'fire_station' ? '#FF9500' : '#34C759');
  L.circleMarker([p.lat, p.lon], {
    radius: p.selected ? 10 : 7, color: '#FFFFFF', weight: 2.5, fillColor: fill, fillOpacity: 1
  }).addTo(map).bindPopup(p.name);
});
</script></body></html>`;
  }, [activeShelterList, activeShelter?.id, routeCoords, isDark, userPos.lat, userPos.lon, userPos.live, navigating]);

  const firstStep = routeInfo?.steps?.[0];
  const secondStep = routeInfo?.steps?.[1];
  const primaryMeters =
    firstStep?.distanceMeters && firstStep.distanceMeters > 0
      ? firstStep.distanceMeters
      : Math.round((routeInfo?.distanceKm ?? activeShelter?.distanceKm ?? 0.3) * 1000);
  const distDisplay = primaryMeters >= 1000 ? `${(primaryMeters / 1000).toFixed(1)} km` : `${primaryMeters} m`;
  const durationMin = routeInfo?.durationMin ?? activeShelter?.etaMinWalk ?? 4;
  const arrivalTime = useMemo(() => {
    const dt = new Date(Date.now() + durationMin * 60 * 1000);
    return `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
  }, [durationMin]);

  const ManeuverIcon = firstStep?.maneuver?.includes('LEFT')
    ? CornerUpLeft
    : firstStep?.maneuver?.includes('RIGHT')
    ? CornerUpRight
    : ArrowUp;
  const NextIcon = secondStep?.maneuver?.includes('RIGHT') ? CornerUpRight : CornerUpLeft;

  const iconFor = (type: Shelter['type']) => {
    if (type === 'hospital') return <Building2 size={17} color={c.blue} strokeWidth={2.1} />;
    if (type === 'fire_station') return <Flame size={17} color={c.orange} strokeWidth={2.1} />;
    return <Shield size={17} color={c.green} strokeWidth={2.1} />;
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <View style={[styles.root, { backgroundColor: c.bg }]}>
        <View style={StyleSheet.absoluteFill}>
          {Platform.OS === 'web'
            ? React.createElement('iframe', {
                srcDoc: mapHtml,
                title: 'Full screen safe map',
                style: { width: '100%', height: '100%', border: 0 },
              })
            : <WebView source={{ html: mapHtml }} style={{ flex: 1 }} />}
        </View>

        <SafeAreaView style={styles.topOverlay} edges={['top']} pointerEvents="box-none">
          <View style={styles.topBar}>
            <View
              style={[
                styles.sourcePill,
                { backgroundColor: isDark ? 'rgba(28,28,30,0.9)' : 'rgba(255,255,255,0.94)' },
              ]}
            >
              <LocateFixed size={13} color={userPos.live ? c.blue : c.labelSecondary} strokeWidth={2.2} />
              <Text style={[styles.sourceText, { color: c.label }]} numberOfLines={1}>
                {userPos.live ? 'Live GPS' : 'Selected area'} | {routeInfo?.source || source}
              </Text>
            </View>

            <ScalePressable
              onPress={onClose}
              style={[
                styles.closeCircle,
                { backgroundColor: isDark ? 'rgba(28,28,30,0.92)' : 'rgba(255,255,255,0.95)' },
              ]}
              accessibilityLabel="Close map"
            >
              <X size={20} color={c.label} strokeWidth={2.2} />
            </ScalePressable>
          </View>

          <View style={[styles.avoidBanner, { backgroundColor: isDark ? 'rgba(56,18,18,0.94)' : 'rgba(255,235,234,0.95)' }]}>
            <AlertTriangle size={14} color={c.red} strokeWidth={2.2} />
            <Text style={[styles.avoidText, { color: c.red }]} numberOfLines={1}>
              {hazardNote}
            </Text>
          </View>
        </SafeAreaView>

        <SafeAreaView style={styles.bottomOverlay} edges={['bottom']} pointerEvents="box-none">
          {showList ? (
            <View
              style={[
                styles.sheetCard,
                {
                  backgroundColor: isDark ? 'rgba(28,28,30,0.97)' : 'rgba(255,255,255,0.97)',
                  borderColor: c.separator,
                },
              ]}
            >
              <View style={styles.sheetHead}>
                <Text style={[styles.sheetTitle, { color: c.label }]}>Choose safe place</Text>
                <ScalePressable onPress={() => setShowList(false)}>
                  <Text style={{ color: c.blue, fontSize: 15, fontWeight: '600' }}>{t.actions.done}</Text>
                </ScalePressable>
              </View>
              <ScrollView style={{ maxHeight: 240 }}>
                {shelters.length === 0 ? (
                  <View style={{ paddingVertical: 18, gap: 6 }}>
                    <Text style={{ color: c.label, fontSize: 14, fontWeight: '600' }}>
                      No verified facilities available for this location
                    </Text>
                    <Text style={{ color: c.labelSecondary, fontSize: 12.5, lineHeight: 18 }}>
                      ClearAlert never substitutes shelters from another city. Use Google Maps search or call your local emergency number.
                    </Text>
                  </View>
                ) : (
                  shelters.map((s, idx) => (
                  <ScalePressable
                    key={s.id}
                    onPress={() => selectShelter(s)}
                    style={[
                      styles.shelterRow,
                      idx < shelters.length - 1 && {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: c.separator,
                      },
                    ]}
                  >
                    <View style={[styles.iconBox, { backgroundColor: c.fill }]}>{iconFor(s.type)}</View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.shelterName, { color: c.label }]} numberOfLines={1}>
                        {s.name}
                      </Text>
                      <Text style={[styles.shelterAddr, { color: c.labelSecondary }]} numberOfLines={1}>
                        {s.address}
                      </Text>
                    </View>
                    <Text style={[styles.shelterEta, { color: c.label }]}>{s.etaMinWalk}m</Text>
                  </ScalePressable>
                  ))
                )}
              </ScrollView>
            </View>
          ) : (
            <View
              style={[
                styles.navCard,
                {
                  backgroundColor: isDark ? 'rgba(28,28,30,0.96)' : 'rgba(255,255,255,0.97)',
                  borderColor: c.separator,
                },
              ]}
            >
              <View style={styles.maneuverRow}>
                <View style={[styles.turnBox, { backgroundColor: isDark ? '#FFFFFF' : '#111113' }]}>
                  <ManeuverIcon size={20} color={isDark ? '#000000' : '#FFFFFF'} strokeWidth={2.4} />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={[styles.distText, { color: c.label }]}>{distDisplay}</Text>
                  <Text style={[styles.streetText, { color: c.labelSecondary }]} numberOfLines={1}>
                    {firstStep?.instructions
                      ? firstStep.instructions.replace(/\s+/g, ' ')
                      : activeShelter?.name || 'Nearest safe haven'}
                  </Text>
                </View>

                {secondStep && (
                  <View style={styles.thenWrap}>
                    <Text style={[styles.thenLabel, { color: c.labelSecondary }]}>then</Text>
                    <NextIcon size={14} color={c.labelSecondary} strokeWidth={2.2} />
                  </View>
                )}
              </View>

              <View style={[styles.etaFooter, { borderTopColor: c.separator, flexDirection: 'column', alignItems: 'stretch', gap: 10 }]}>
                <View style={styles.etaLeft}>
                  <Text style={[styles.etaBold, { color: c.label }]}>{durationMin} min</Text>
                  <Text style={[styles.etaAt, { color: c.labelSecondary }]}>there at {arrivalTime}</Text>
                </View>

                <View style={[styles.etaBtns, { justifyContent: 'space-between' }]}>
                  <ScalePressable
                    onPress={() => openInGoogleMaps(activeShelter)}
                    style={[styles.changeBtn, { flex: 1, backgroundColor: c.fill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 }]}
                    accessibilityLabel="Open in Google Maps"
                  >
                    <ExternalLink size={12} color={c.label} strokeWidth={2.2} />
                    <Text style={[styles.changeText, { color: c.label }]}>Google Maps</Text>
                  </ScalePressable>
                  <ScalePressable
                    onPress={() => setShowList(true)}
                    style={[styles.changeBtn, { flex: 1, backgroundColor: c.fill, alignItems: 'center', justifyContent: 'center' }]}
                  >
                    <Text style={[styles.changeText, { color: c.label }]}>Places</Text>
                  </ScalePressable>
                  <ScalePressable
                    onPress={() => setNavigating((v) => !v)}
                    style={[
                      styles.endBtn,
                      { flex: 1, justifyContent: 'center', backgroundColor: navigating ? c.red : isDark ? '#FFFFFF' : '#111113' },
                    ]}
                  >
                    {!navigating && <Navigation size={13} color={isDark ? '#000' : '#FFF'} strokeWidth={2.4} />}
                    <Text
                      style={[
                        styles.endText,
                        { color: navigating ? '#FFFFFF' : isDark ? '#000000' : '#FFFFFF' },
                      ]}
                    >
                      {navigating ? 'End' : 'Start'}
                    </Text>
                  </ScalePressable>
                </View>
              </View>
            </View>
          )}
        </SafeAreaView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  topOverlay: { position: 'absolute', top: 0, left: 0, right: 0, gap: 8 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACE.lg,
    paddingTop: SPACE.sm,
  },
  sourcePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    maxWidth: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
  },
  sourceText: { fontSize: 12, fontWeight: '600' },
  closeCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 4,
  },
  avoidBanner: {
    marginHorizontal: SPACE.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  avoidText: { fontSize: 12, fontWeight: '600' },
  bottomOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: SPACE.md,
    paddingBottom: SPACE.sm,
  },
  navCard: {
    borderRadius: 22,
    padding: 16,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 22,
    elevation: 8,
  },
  maneuverRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  turnBox: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  distText: { fontSize: 24, fontWeight: '700', letterSpacing: -0.5, fontVariant: ['tabular-nums'] },
  streetText: { fontSize: 13.5, fontWeight: '500', marginTop: 1 },
  thenWrap: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  thenLabel: { fontSize: 13, fontWeight: '500' },
  etaFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  etaLeft: { flexDirection: 'row', alignItems: 'baseline', gap: 7 },
  etaBold: { fontSize: 16, fontWeight: '700', fontVariant: ['tabular-nums'] },
  etaAt: { fontSize: 14, fontWeight: '400', fontVariant: ['tabular-nums'] },
  etaBtns: { flexDirection: 'row', gap: 8 },
  changeBtn: { minHeight: 38, paddingHorizontal: 14, borderRadius: 11, justifyContent: 'center' },
  changeText: { fontSize: 14, fontWeight: '600' },
  endBtn: {
    minHeight: 38,
    paddingHorizontal: 16,
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    justifyContent: 'center',
  },
  endText: { fontSize: 14, fontWeight: '700' },
  sheetCard: {
    borderRadius: 22,
    padding: 16,
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 22,
    elevation: 8,
  },
  sheetHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  sheetTitle: { fontSize: 16, fontWeight: '700' },
  shelterRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11 },
  iconBox: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  shelterName: { fontSize: 14.5, fontWeight: '600' },
  shelterAddr: { fontSize: 12, marginTop: 1 },
  shelterEta: { fontSize: 13.5, fontWeight: '700', fontVariant: ['tabular-nums'] },
});
