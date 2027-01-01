import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  LinearGradient,
  Path,
  Polygon,
  Rect,
  Stop,
} from 'react-native-svg';
import { CornerUpLeft, CornerUpRight, ArrowUp } from 'lucide-react-native';
import { decodePolyline, LatLng } from '../../lib/polyline';
import { usePalette } from '../../lib/theme';
import { ScalePressable } from '../ScalePressable';

export interface RouteStepInfo {
  distanceMeters: number;
  maneuver: string;
  instructions: string;
}

interface TurnByTurnRouteCardProps {
  destinationName: string;
  distanceKm: number;
  durationMin: number;
  encodedPolyline?: string | null;
  steps?: RouteStepInfo[];
  sourceLabel: string;
  onPressMap?: () => void;
  onEnd?: () => void;
  endLabel?: string;
}

// Monochrome turn-by-turn navigation card driven by live Google Maps Routes API data.
export const TurnByTurnRouteCard: React.FC<TurnByTurnRouteCardProps> = ({
  destinationName,
  distanceKm,
  durationMin,
  encodedPolyline,
  steps = [],
  sourceLabel,
  onPressMap,
  onEnd,
  endLabel = 'End',
}) => {
  const c = usePalette();
  const isDark = c.mode === 'dark';

  const firstStep = steps[0];
  const secondStep = steps[1];

  const primaryMeters =
    firstStep?.distanceMeters && firstStep.distanceMeters > 0
      ? firstStep.distanceMeters
      : Math.round(distanceKm * 1000);
  const distDisplay =
    primaryMeters >= 1000 ? `${(primaryMeters / 1000).toFixed(1)} km` : `${primaryMeters} m`;

  const streetText = firstStep?.instructions
    ? firstStep.instructions.replace(/\s+/g, ' ').slice(0, 38)
    : destinationName;

  const arrivalTime = useMemo(() => {
    const dt = new Date(Date.now() + durationMin * 60 * 1000);
    return `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
  }, [durationMin]);

  const points: LatLng[] = useMemo(() => {
    if (encodedPolyline) {
      const decoded = decodePolyline(encodedPolyline);
      if (decoded.length >= 2) return decoded;
    }
    // Crisp fallback bend when no polyline is available yet
    return [
      { lat: 0, lon: 0.42 },
      { lat: 0.46, lon: 0.36 },
      { lat: 0.56, lon: 0.72 },
      { lat: 0.88, lon: 0.68 },
    ];
  }, [encodedPolyline]);

  const mapW = 320;
  const mapH = 160;
  const padX = 48;
  const padY = 24;

  const svgPoints = useMemo(() => {
    const lats = points.map((p) => p.lat);
    const lons = points.map((p) => p.lon);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLon = Math.min(...lons);
    const maxLon = Math.max(...lons);
    const spanLat = Math.max(0.0005, maxLat - minLat);
    const spanLon = Math.max(0.0005, maxLon - minLon);

    return points.map((p) => ({
      x: padX + ((p.lon - minLon) / spanLon) * (mapW - padX * 2),
      y: mapH - padY - ((p.lat - minLat) / spanLat) * (mapH - padY * 2),
    }));
  }, [points]);

  const pathD = useMemo(
    () =>
      svgPoints
        .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
        .join(' '),
    [svgPoints]
  );

  const startPt = svgPoints[0] || { x: mapW / 2, y: mapH - 28 };
  const routeStroke = isDark ? '#FFFFFF' : '#111113';
  const roadColor = isDark ? '#2C2C2E' : '#FFFFFF';
  const blockBg = isDark ? '#141416' : '#EDEDEF';

  const ManeuverIcon =
    firstStep?.maneuver?.includes('LEFT')
      ? CornerUpLeft
      : firstStep?.maneuver?.includes('RIGHT')
      ? CornerUpRight
      : ArrowUp;

  const NextIcon = secondStep?.maneuver?.includes('RIGHT') ? CornerUpRight : CornerUpLeft;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: c.surface,
          borderColor: c.separator,
        },
      ]}
    >
      {/* Top maneuver row */}
      <View style={styles.topRow}>
        <View style={[styles.turnBox, { backgroundColor: isDark ? '#FFFFFF' : '#111113' }]}>
          <ManeuverIcon size={20} color={isDark ? '#000000' : '#FFFFFF'} strokeWidth={2.4} />
        </View>

        <View style={{ flex: 1 }}>
          <Text style={[styles.distBig, { color: c.label }]} allowFontScaling>
            {distDisplay}
          </Text>
          <Text style={[styles.street, { color: c.labelSecondary }]} numberOfLines={1}>
            {streetText}
          </Text>
        </View>

        {secondStep && (
          <View style={styles.thenWrap}>
            <Text style={[styles.thenText, { color: c.labelSecondary }]}>then</Text>
            <NextIcon size={14} color={c.labelSecondary} strokeWidth={2.2} />
          </View>
        )}
      </View>

      {/* Monochrome vector route preview */}
      <ScalePressable onPress={onPressMap} style={[styles.mapWrap, { backgroundColor: blockBg }]}>
        <Svg width="100%" height={mapH} viewBox={`0 0 ${mapW} ${mapH}`} preserveAspectRatio="xMidYMid slice">
          <Defs>
            <LinearGradient id="routeFade" x1="0" y1="1" x2="0.4" y2="0">
              <Stop offset="0" stopColor={routeStroke} stopOpacity="1" />
              <Stop offset="0.72" stopColor={routeStroke} stopOpacity="0.68" />
              <Stop offset="1" stopColor={routeStroke} stopOpacity="0.16" />
            </LinearGradient>
          </Defs>

          {/* Subtle stylized city street grid (tilted perspective) */}
          <G transform="translate(10, 4) skewX(-8)">
            <Rect x="-20" y="0" width="380" height={mapH} fill={blockBg} />
            {[26, 68, 112, 148].map((y) => (
              <Path key={`h-${y}`} d={`M -20 ${y} L 380 ${y - 10}`} stroke={roadColor} strokeWidth="9" />
            ))}
            {[28, 92, 158, 224, 286].map((x) => (
              <Path key={`v-${x}`} d={`M ${x} -10 L ${x + 22} ${mapH + 10}`} stroke={roadColor} strokeWidth="9" />
            ))}
          </G>

          {/* Real decoded Google Routes polyline */}
          <Path
            d={pathD}
            fill="none"
            stroke="url(#routeFade)"
            strokeWidth={6}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Current user directional cursor */}
          <Circle cx={startPt.x} cy={startPt.y} r={14} fill={isDark ? '#1C1C1E' : '#FFFFFF'} />
          <Circle cx={startPt.x} cy={startPt.y} r={14} fill="none" stroke={c.separator} strokeWidth={1.5} />
          <Polygon
            points={`${startPt.x},${startPt.y - 6} ${startPt.x + 5},${startPt.y + 5} ${startPt.x},${startPt.y + 2} ${startPt.x - 5},${startPt.y + 5}`}
            fill={routeStroke}
          />
        </Svg>
      </ScalePressable>

      {/* Bottom ETA + End action */}
      <View style={styles.bottomRow}>
        <View style={styles.etaWrap}>
          <Text style={[styles.etaMin, { color: c.label }]}>{durationMin} min</Text>
          <Text style={[styles.etaAt, { color: c.labelSecondary }]}>there at {arrivalTime}</Text>
        </View>

        <ScalePressable
          onPress={onEnd || onPressMap}
          style={[styles.endBtn, { backgroundColor: c.fill }]}
        >
          <Text style={[styles.endText, { color: c.label }]}>{endLabel}</Text>
        </ScalePressable>
      </View>

      <Text style={[styles.sourceTag, { color: c.labelTertiary }]}>{sourceLabel}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    padding: 16,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 18,
    elevation: 3,
  },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  turnBox: {
    width: 40,
    height: 40,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  distBig: { fontSize: 22, fontWeight: '700', letterSpacing: -0.4, fontVariant: ['tabular-nums'] },
  street: { fontSize: 13.5, fontWeight: '500', marginTop: 1 },
  thenWrap: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  thenText: { fontSize: 13, fontWeight: '500' },
  mapWrap: { borderRadius: 14, overflow: 'hidden' },
  bottomRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  etaWrap: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  etaMin: { fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
  etaAt: { fontSize: 14, fontWeight: '400', fontVariant: ['tabular-nums'] },
  endBtn: {
    minHeight: 36,
    paddingHorizontal: 18,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  endText: { fontSize: 14, fontWeight: '600' },
  sourceTag: { fontSize: 11, fontWeight: '500', marginTop: -4 },
});
