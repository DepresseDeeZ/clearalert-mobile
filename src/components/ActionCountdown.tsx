import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Clock } from 'lucide-react-native';
import { usePalette } from '../lib/theme';

interface ActionCountdownProps {
  targetMs: number;
  label: string;
  color: string;
}

export const ActionCountdown: React.FC<ActionCountdownProps> = React.memo(
  ({ targetMs, label, color }) => {
    const c = usePalette();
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
        ? `${h}h ${String(m).padStart(2, '0')}m`
        : `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;

    return (
      <View style={styles.row}>
        <Clock size={14} color={color} strokeWidth={2.2} />
        <Text style={[styles.text, { color }]} allowFontScaling>
          {text}
        </Text>
        <Text style={[styles.label, { color: c.labelSecondary }]} allowFontScaling>
          {label}
        </Text>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  text: { fontSize: 13.5, fontWeight: '700', fontVariant: ['tabular-nums'] },
  label: { fontSize: 13.5, fontWeight: '400' },
});
