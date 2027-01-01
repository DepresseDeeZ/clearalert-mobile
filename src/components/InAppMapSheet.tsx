import React, { useMemo, useState } from 'react';
import { Modal, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { Building2, Flame, MapPin, Shield, X } from 'lucide-react-native';
import { Shelter } from '../lib/types';
import { PADERBORN } from '../data/presets';
import { getApiBase } from '../lib/api';
import { COLORS, RADIUS, SPACE } from '../lib/theme';
import { ScalePressable } from './ScalePressable';

interface InAppMapSheetProps {
  visible: boolean;
  onClose: () => void;
  shelters: Shelter[];
  source: string;
}

export const InAppMapSheet: React.FC<InAppMapSheetProps> = ({
  visible,
  onClose,
  shelters,
  source,
}) => {
  const [selected, setSelected] = useState<Shelter | null>(shelters[0] || null);
  const [routeInfo, setRouteInfo] = useState<{ distanceKm: number; durationMin: number; source: string } | null>(null);

  const activeShelter = selected || shelters[0] || null;

  const selectShelter = async (s: Shelter) => {
    setSelected(s);
    setRouteInfo({ distanceKm: s.distanceKm, durationMin: s.etaMinWalk, source: 'Calculating...' });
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
          source: data.source,
        });
      }
    } catch {
      setRouteInfo({ distanceKm: s.distanceKm, durationMin: s.etaMinWalk, source: 'Estimated walk' });
    }
  };

  const mapHtml = useMemo(() => {
    const destLat = activeShelter?.lat ?? PADERBORN.lat;
    const destLon = activeShelter?.lon ?? PADERBORN.lon;
    const pinsJson = JSON.stringify(shelters.map((s) => ({ name: s.name, lat: s.lat, lon: s.lon, type: s.type })));
    return `<!doctype html>
<html><head><meta name="viewport" content="width=device-width,initial-scale=1"/>
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<style>html,body,#map{margin:0;padding:0;height:100%;width:100%;background:#EEECE5;font-family:system-ui,sans-serif;}</style>
</head><body><div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
const map = L.map('map', { zoomControl: true }).setView([${PADERBORN.lat}, ${PADERBORN.lon}], 14);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: 'OSM' }).addTo(map);
L.circleMarker([${PADERBORN.lat}, ${PADERBORN.lon}], { radius: 8, color: '#fff', weight: 3, fillColor: '#141619', fillOpacity: 1 }).addTo(map).bindPopup('Home (Paderborn)');
const pins = ${pinsJson};
pins.forEach(p => {
  const c = p.type === 'hospital' ? '#1A4DB5' : p.type === 'fire_station' ? '#9A4D09' : '#0F6E56';
  L.circleMarker([p.lat, p.lon], { radius: 8, color: '#fff', weight: 2.5, fillColor: c, fillOpacity: 1 }).addTo(map).bindPopup(p.name);
});
const line = L.polyline([[${PADERBORN.lat}, ${PADERBORN.lon}], [${destLat}, ${destLon}]], { color: '#1A4DB5', weight: 4, dashArray: '6 8' }).addTo(map);
map.fitBounds(line.getBounds().pad(0.45));
</script></body></html>`;
  }, [shelters, activeShelter?.lat, activeShelter?.lon]);

  const iconFor = (type: Shelter['type']) => {
    if (type === 'hospital') return <Building2 size={18} color={COLORS.official} strokeWidth={2} />;
    if (type === 'fire_station') return <Flame size={18} color={COLORS.caution} strokeWidth={2} />;
    return <Shield size={18} color={COLORS.safe} strokeWidth={2} />;
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title} allowFontScaling>
              Safe places nearby
            </Text>
            <Text style={styles.sub}>{source}</Text>
          </View>
          <ScalePressable onPress={onClose} style={styles.closeBtn} accessibilityLabel="Close map">
            <X size={20} color={COLORS.ink} strokeWidth={2} />
          </ScalePressable>
        </View>

        <View style={styles.mapFrame}>
          {Platform.OS === 'web' ? (
            // On web preview, embed the same Leaflet HTML in an iframe so the map stays inside ClearAlert
            React.createElement('iframe', {
              srcDoc: mapHtml,
              title: 'Safe places map',
              style: { width: '100%', height: '100%', border: 0 },
            })
          ) : (
            <WebView source={{ html: mapHtml }} style={{ flex: 1 }} />
          )}
        </View>

        {activeShelter && (
          <View style={styles.routeStrip}>
            <Text style={styles.routeTitle} numberOfLines={1}>
              Route to {activeShelter.name}
            </Text>
            <Text style={styles.routeMeta}>
              {(routeInfo?.distanceKm ?? activeShelter.distanceKm).toFixed(1)} km, about {routeInfo?.durationMin ?? activeShelter.etaMinWalk} min walk
            </Text>
          </View>
        )}

        <ScrollView contentContainerStyle={styles.list}>
          {shelters.map((s) => {
            const isSelected = activeShelter?.id === s.id;
            return (
              <ScalePressable
                key={s.id}
                onPress={() => selectShelter(s)}
                style={[styles.row, isSelected && styles.rowSelected]}
              >
                <View style={styles.iconBox}>{iconFor(s.type)}</View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name} allowFontScaling>
                    {s.name}
                  </Text>
                  <View style={styles.addrRow}>
                    <MapPin size={12} color={COLORS.inkMuted} strokeWidth={2} />
                    <Text style={styles.addr} numberOfLines={1}>
                      {s.address}
                    </Text>
                  </View>
                </View>
                <Text style={styles.eta}>{s.etaMinWalk} min</Text>
              </ScalePressable>
            );
          })}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.canvas },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACE.xl,
    paddingVertical: SPACE.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
    backgroundColor: COLORS.surface,
  },
  title: { fontSize: 18, fontWeight: '700', color: COLORS.ink },
  sub: { fontSize: 12, color: COLORS.inkMuted, marginTop: 1 },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceMuted,
  },
  mapFrame: {
    height: 290,
    width: '100%',
    backgroundColor: COLORS.surfaceMuted,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  routeStrip: {
    backgroundColor: COLORS.officialBg,
    paddingHorizontal: SPACE.xl,
    paddingVertical: SPACE.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  routeTitle: { fontSize: 14, fontWeight: '700', color: COLORS.official },
  routeMeta: { fontSize: 13, color: COLORS.inkSecondary, marginTop: 2, fontVariant: ['tabular-nums'] },
  list: { paddingHorizontal: SPACE.xl, paddingBottom: 32 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 68,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  rowSelected: {
    backgroundColor: COLORS.surfaceMuted,
    marginHorizontal: -SPACE.xl,
    paddingHorizontal: SPACE.xl,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.button,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 15, fontWeight: '700', color: COLORS.ink },
  addrRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  addr: { fontSize: 12.5, color: COLORS.inkMuted, flex: 1 },
  eta: { fontSize: 14, fontWeight: '700', color: COLORS.ink, fontVariant: ['tabular-nums'] },
});
