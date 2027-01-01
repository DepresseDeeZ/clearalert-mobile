import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface AnimatedDonutGaugeProps {
  value: number;
  max?: number;
  size?: number;
  thickness?: number;
  color: string;
  trackColor: string;
  label: string;
  sublabel?: string;
  labelColor: string;
  sublabelColor: string;
}

// Adapted from beUI Native (github.com/starc007/beui-native) Donut widget.
// Uses react-native-svg + Reanimated with zero uniwind dependency.
export const AnimatedDonutGauge: React.FC<AnimatedDonutGaugeProps> = ({
  value,
  max = 100,
  size = 112,
  thickness = 10,
  color,
  trackColor,
  label,
  sublabel,
  labelColor,
  sublabelColor,
}) => {
  const reduced = useReducedMotion();
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = Math.max(0, Math.min(1, value / Math.max(1, max)));
  const progress = useSharedValue(reduced ? ratio : 0);

  useEffect(() => {
    if (reduced) {
      progress.value = ratio;
      return;
    }
    progress.value = withTiming(ratio, {
      duration: 720,
      easing: Easing.out(Easing.cubic),
    });
  }, [ratio, reduced]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - progress.value),
  }));

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={thickness}
        />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={thickness}
          strokeLinecap="round"
          strokeDasharray={circumference}
          animatedProps={animatedProps}
        />
      </Svg>
      <View style={styles.center}>
        <Text style={[styles.value, { color: labelColor }]}>{label}</Text>
        {sublabel ? (
          <Text style={[styles.sub, { color: sublabelColor }]}>{sublabel}</Text>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  center: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  value: { fontSize: 22, fontWeight: '700', fontVariant: ['tabular-nums'], letterSpacing: -0.5 },
  sub: { fontSize: 10.5, fontWeight: '600', marginTop: 1, textTransform: 'uppercase', letterSpacing: 0.4 },
});
