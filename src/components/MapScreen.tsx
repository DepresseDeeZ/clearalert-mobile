import React from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Building2, Flame, MapPin, Navigation, Shield } from 'lucide-react-native';
import { Shelter } from '../lib/types';
import { THEME } from '../lib/theme';
import { PADERBORN } from '../data/presets';
import { ScalePressable } from './ScalePressable';

interface MapScreenProps {
  shelters: Shelter[];
}

export const MapScreen: React.FC<MapScreenProps> = ({ shelters }) => {
  const openGoogleMaps = (lat: number, lon: number) => {
    const url = `https://www.google.com/maps/dir/?api=1&origin=${PADERBORN.lat},${PADERBORN.lon}&destination=${lat},${lon}`;
    Linking.openURL(url);
  };

  const renderIcon = (type: Shelter['type']) => {
    if (type === 'hospital') return <Building2 size={18} color={THEME.official} />;
    if (type === 'fire_station') return <Flame size={18} color={THEME.watch} />;
    return <Shield size={18} color={THEME.ready} />;
  };

  return (
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      <View style={styles.heroCard}>
        <Text style={styles.eyebrow}>SAFE HAVEN ROUTING</Text>
        <Text style={styles.title}>Nearest Shelters in Paderborn</Text>
        <Text style={styles.sub}>
          Verified hospitals, rescue hubs, and high-ground gathering halls with one-tap turn-by-turn Google Maps navigation.
        </Text>
        <ScalePressable
          onPress={() => openGoogleMaps(shelters[0]?.lat ?? PADERBORN.lat, shelters[0]?.lon ?? PADERBORN.lon)}
          style={styles.heroBtn}
        >
          <Navigation size={16} color="#FFFFFF" />
          <Text style={styles.heroBtnText}>Route to Nearest Safe Haven</Text>
        </ScalePressable>
      </View>

      {shelters.map((s) => (
        <View key={s.id} style={styles.card}>
          <View style={styles.row}>
            <View style={styles.iconBox}>{renderIcon(s.type)}</View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{s.name}</Text>
              <View style={styles.addrRow}>
                <MapPin size={12} color={THEME.inkMuted} />
                <Text style={styles.addr}>{s.address}</Text>
              </View>
              <Text style={styles.note}>{s.note}</Text>
            </View>
          </View>

          <View style={styles.footer}>
            <Text style={styles.dist}>
              {s.distanceKm.toFixed(1)} km &bull; ~{s.etaMinWalk} min walk
            </Text>
            <ScalePressable onPress={() => openGoogleMaps(s.lat, s.lon)} style={styles.mapBtn}>
              <Navigation size={13} color="#FFFFFF" />
              <Text style={styles.mapBtnText}>Google Maps</Text>
            </ScalePressable>
          </View>
        </View>
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll: { padding: 16, gap: 12, paddingBottom: 32 },
  heroCard: {
    backgroundColor: THEME.ink,
    borderRadius: THEME.radiusCard,
    padding: 20,
    gap: 8,
  },
  eyebrow: { fontSize: 10.5, fontWeight: '700', letterSpacing: 1, color: '#9CA3AF' },
  title: { fontSize: 22, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.4 },
  sub: { fontSize: 13.5, color: '#D1D5DB', lineHeight: 19 },
  heroBtn: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: THEME.official,
    borderRadius: THEME.radiusInner,
    paddingVertical: 13,
  },
  heroBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  card: {
    backgroundColor: THEME.surface,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: THEME.radiusCard,
    padding: 16,
    gap: 12,
  },
  row: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: THEME.subtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 15, fontWeight: '700', color: THEME.ink },
  addrRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  addr: { fontSize: 12, color: THEME.inkMuted },
  note: { fontSize: 12, color: THEME.inkSecondary, marginTop: 4 },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: THEME.border,
  },
  dist: { fontSize: 12.5, fontWeight: '600', color: THEME.inkSecondary, fontVariant: ['tabular-nums'] },
  mapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: THEME.official,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  mapBtnText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' },
});
