import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { THEME } from '../lib/theme';

interface CountdownRingProps {
  label: string;
  timeText: string;
  progress: number; // 0 to 1
  color: string;
}

export const CountdownRing: React.FC<CountdownRingProps> = ({
  label,
  timeText,
  progress,
  color,
}) => {
  const size = 64;
  const stroke = 5;
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const dashOffset = circumference * (1 - Math.max(0, Math.min(1, progress)));

  return (
    <View style={styles.wrap}>
      <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={THEME.border} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          fill="none"
        />
      </Svg>
      <View style={styles.textWrap}>
        <Text style={[styles.time, { color }]}>{timeText}</Text>
        <Text style={styles.label}>{label}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: THEME.surface,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: THEME.radiusInner,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  textWrap: {
    justifyContent: 'center',
  },
  time: {
    fontSize: 20,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.4,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: THEME.inkMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
});
