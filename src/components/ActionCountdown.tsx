import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Clock } from 'lucide-react-native';
import { COLORS } from '../lib/theme';

interface ActionCountdownProps {
  targetMs: number;
  label: string;
  color: string;
}

// Isolated leaf timer so ticking every second never re-renders the parent Now screen.
export const ActionCountdown: React.FC<ActionCountdownProps> = React.memo(
  ({ targetMs, label, color }) => {
    const [remainingSec, setRemainingSec] = useState(() =>
      Math.max(0, Math.floor((targetMs - Date.now()) / 1000))
    );

    useEffect(() => {
      const update = () => setRemainingSec(Math.max(0, Math.floor((targetMs - Date.now()) / 1000)));
      update();
      const id = setInterval(update, 1000);
      return () => clearInterval(id);
    }, [targetMs]);

    const h = Math.floor(remainingSec / 3600);
    const m = Math.floor((remainingSec % 3600) / 60);
    const s = remainingSec % 60;
    const text =
      h > 0
        ? `${h}h ${String(m).padStart(2, '0')}m left`
        : `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')} left`;

    return (
      <View style={styles.row}>
        <Clock size={14} color={color} strokeWidth={2} />
        <Text style={[styles.text, { color }]} allowFontScaling>
          {text}
        </Text>
        <Text style={styles.label} allowFontScaling>
          {label}
        </Text>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  text: {
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  label: {
    fontSize: 13,
    fontWeight: '400',
    color: COLORS.inkMuted,
  },
});
