import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { Building2, Flame, MapPin, Shield } from 'lucide-react-native';
import { Language, Shelter } from '../lib/types';
import { COPY } from '../lib/i18n';
import { PADERBORN } from '../data/presets';
import { getApiBase } from '../lib/api';
import { RADIUS, SPACE, TYPE, usePalette } from '../lib/theme';
import { ScalePressable } from './ScalePressable';
import { RouteStepInfo, TurnByTurnRouteCard } from './ui/TurnByTurnRouteCard';

interface InAppMapSheetProps {
  visible: boolean;
  onClose: () => void;
  shelters: Shelter[];
  source: string;
  language: Language;
}

export const InAppMapSheet: React.FC<InAppMapSheetProps> = ({
  visible,
  onClose,
  shelters,
  source,
  language,
}) => {
  const c = usePalette();
  const t = COPY[language];
  const [selected, setSelected] = useState<Shelter | null>(shelters[0] || null);
  const [routeInfo, setRouteInfo] = useState<{
    distanceKm: number;
    durationMin: number;
    source: string;
    encodedPolyline?: string | null;
    steps?: RouteStepInfo[];
  } | null>(null);

  const activeShelter = selected || shelters[0] || null;

  const selectShelter = async (s: Shelter) => {
    setSelected(s);
    setRouteInfo({ distanceKm: s.distanceKm, durationMin: s.etaMinWalk, source: 'Loading route...' });
    try {
      const resp = await fetch(`${getApiBase()}/api/route`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          originLat: PADERBORN.lat,
          originLon: PADERBORN.lon,
          destLat: s.lat,
          destLon: s.lon,
          mode: 'WALK',
        }),
      });
      if (resp.ok) {
        const data = await resp.json();
        setRouteInfo({
          distanceKm: data.distanceKm,
          durationMin: data.durationMin,
          source: data.source || 'Google Routes API',
          encodedPolyline: data.encodedPolyline || null,
          steps: Array.isArray(data.steps) ? data.steps : [],
        });
      }
    } catch {
      setRouteInfo({ distanceKm: s.distanceKm, durationMin: s.etaMinWalk, source: 'Estimated walk' });
    }
  };

  useEffect(() => {
    if (visible && activeShelter && !routeInfo?.encodedPolyline) {
      selectShelter(activeShelter);
    }
  }, [visible]);

  const mapHtml = useMemo(() => {
    const destLat = activeShelter?.lat ?? PADERBORN.lat;
    const destLon = activeShelter?.lon ?? PADERBORN.lon;
    const pinsJson = JSON.stringify(shelters.map((s) => ({ name: s.name, lat: s.lat, lon: s.lon, type: s.type })));
    return `<!doctype html>
<html><head><meta name="viewport" content="width=device-width,initial-scale=1"/>
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<style>html,body,#map{margin:0;padding:0;height:100%;width:100%;background:${c.bg};font-family:-apple-system,system-ui,sans-serif;}</style>
</head><body><div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
const map = L.map('map', { zoomControl: true }).setView([${PADERBORN.lat}, ${PADERBORN.lon}], 14);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: 'OSM' }).addTo(map);
L.circleMarker([${PADERBORN.lat}, ${PADERBORN.lon}], { radius: 8, color: '#fff', weight: 3, fillColor: '#000', fillOpacity: 1 }).addTo(map).bindPopup('Home');
const pins = ${pinsJson};
pins.forEach(p => {
  const col = p.type === 'hospital' ? '#007AFF' : p.type === 'fire_station' ? '#FF9500' : '#34C759';
  L.circleMarker([p.lat, p.lon], { radius: 8, color: '#fff', weight: 2.5, fillColor: col, fillOpacity: 1 }).addTo(map).bindPopup(p.name);
});
const line = L.polyline([[${PADERBORN.lat}, ${PADERBORN.lon}], [${destLat}, ${destLon}]], { color: '#007AFF', weight: 4, dashArray: '6 8' }).addTo(map);
map.fitBounds(line.getBounds().pad(0.45));
</script></body></html>`;
  }, [shelters, activeShelter?.lat, activeShelter?.lon, c.bg]);

  const iconFor = (type: Shelter['type']) => {
    if (type === 'hospital') return <Building2 size={18} color={c.blue} strokeWidth={2.1} />;
    if (type === 'fire_station') return <Flame size={18} color={c.orange} strokeWidth={2.1} />;
    return <Shield size={18} color={c.green} strokeWidth={2.1} />;
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <SafeAreaView style={[styles.root, { backgroundColor: c.bg }]} edges={['top', 'bottom']}>
        <View style={[styles.header, { borderBottomColor: c.separator, backgroundColor: c.surface }]}>
          <View>
            <Text style={[TYPE.headline, { color: c.label }]}>{t.actions.openMap}</Text>
            <Text style={[TYPE.caption, { color: c.labelSecondary }]}>{source}</Text>
          </View>
          <ScalePressable onPress={onClose} style={styles.doneBtn}>
            <Text style={[TYPE.headline, { color: c.blue }]}>{t.actions.done}</Text>
          </ScalePressable>
        </View>

        <ScrollView contentContainerStyle={styles.list}>
          {activeShelter && (
            <View style={{ marginBottom: SPACE.md }}>
              <TurnByTurnRouteCard
                destinationName={activeShelter.name}
                distanceKm={routeInfo?.distanceKm ?? activeShelter.distanceKm}
                durationMin={routeInfo?.durationMin ?? activeShelter.etaMinWalk}
                encodedPolyline={routeInfo?.encodedPolyline}
                steps={routeInfo?.steps}
                sourceLabel={routeInfo?.source || source}
                onEnd={onClose}
                endLabel={t.actions.done}
              />
            </View>
          )}

          <View style={[styles.group, { backgroundColor: c.surface }]}>
            {shelters.map((s, idx) => {
              const isSelected = activeShelter?.id === s.id;
              return (
                <ScalePressable
                  key={s.id}
                  onPress={() => selectShelter(s)}
                  style={[
                    styles.row,
                    isSelected && { backgroundColor: c.fill },
                    idx < shelters.length - 1 && {
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: c.separator,
                    },
                  ]}
                >
                  <View style={[styles.iconBox, { backgroundColor: c.bg }]}>{iconFor(s.type)}</View>
                  <View style={{ flex: 1 }}>
                    <Text style={[TYPE.headline, { fontSize: 15.5, color: c.label }]}>{s.name}</Text>
                    <View style={styles.addrRow}>
                      <MapPin size={12} color={c.labelTertiary} strokeWidth={2} />
                      <Text style={[TYPE.caption, { color: c.labelSecondary, flex: 1 }]} numberOfLines={1}>
                        {s.address}
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.eta, { color: c.label }]}>{s.etaMinWalk}m</Text>
                </ScalePressable>
              );
            })}
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACE.xl,
    paddingVertical: SPACE.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  doneBtn: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 4 },
  mapFrame: { height: 290, width: '100%', borderBottomWidth: StyleSheet.hairlineWidth },
  routeStrip: { paddingHorizontal: SPACE.xl, paddingVertical: SPACE.md, gap: 2 },
  list: { padding: SPACE.lg, paddingBottom: 32 },
  group: { borderRadius: RADIUS.group, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 66,
    paddingHorizontal: SPACE.lg,
    paddingVertical: 12,
  },
  iconBox: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  addrRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  eta: { fontSize: 14, fontWeight: '700', fontVariant: ['tabular-nums'] },
});
