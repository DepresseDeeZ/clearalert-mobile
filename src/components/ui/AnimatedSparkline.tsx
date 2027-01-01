import React, { useEffect, useId, useState } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { useReducedMotion } from 'react-native-reanimated';

const AnimatedPath = Animated.createAnimatedComponent(Path);

interface AnimatedSparklineProps {
  values: number[];
  height?: number;
  color: string;
  strokeWidth?: number;
}

// Adapted from beUI Native (github.com/starc007/beui-native) sparkline component
// using react-native-svg + Reanimated without uniwind lock-in.
export const AnimatedSparkline: React.FC<AnimatedSparklineProps> = ({
  values,
  height = 68,
  color,
  strokeWidth = 2.5,
}) => {
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const progress = useSharedValue(reduced ? 1 : 0);
  const gradId = `sp-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  const safeVals = values.length >= 2 ? values : [0.4, 0.4, 0.4];
  const min = Math.min(...safeVals);
  const max = Math.max(...safeVals);
  const range = Math.max(0.01, max - min);
  const pad = 8;

  useEffect(() => {
    if (!width) return;
    if (reduced) {
      progress.value = 1;
      return;
    }
    progress.value = 0;
    progress.value = withTiming(1, { duration: 680, easing: Easing.out(Easing.cubic) });
  }, [width, safeVals.join(','), reduced]);

  const points = safeVals.map((v, i) => {
    const x = pad + (i / (safeVals.length - 1)) * Math.max(1, width - pad * 2);
    const y = pad + (1 - (v - min) / range) * Math.max(1, height - pad * 2);
    return { x, y };
  });

  const lineD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaD = `${lineD} L ${points[points.length - 1].x.toFixed(1)} ${height} L ${points[0].x.toFixed(1)} ${height} Z`;
  const lastPt = points[points.length - 1];
  const approxLength = Math.max(120, width * 1.4);

  const animatedLineProps = useAnimatedProps(() => ({
    strokeDashoffset: approxLength * (1 - progress.value),
  }));

  return (
    <View
      style={{ height, width: '100%' }}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`7-day trend from ${safeVals[0]} to ${safeVals[safeVals.length - 1]}`}
    >
      {width > 0 && (
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={color} stopOpacity={0.22} />
              <Stop offset="1" stopColor={color} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path d={areaD} fill={`url(#${gradId})`} />
          <AnimatedPath
            d={lineD}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={approxLength}
            animatedProps={animatedLineProps}
          />
          <Circle cx={lastPt.x} cy={lastPt.y} r={4.5} fill={color} stroke="#FFFFFF" strokeWidth={2} />
        </Svg>
      )}
    </View>
  );
};
