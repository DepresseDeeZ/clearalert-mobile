import React, { useState } from 'react';
import { PanResponder, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Phone } from 'lucide-react-native';
import { RADIUS } from '../../lib/theme';

interface SlideToCallProps {
  label: string;
  onComplete: () => void;
  trackColor?: string;
  thumbColor?: string;
}

// Adapted from beUI Native (github.com/starc007/beui-native) slide-button.
// Uses PanResponder + Reanimated for rock-solid compatibility inside both Expo Go and Web.
export const SlideToCall: React.FC<SlideToCallProps> = ({
  label,
  onComplete,
  trackColor = '#2C2C2E',
  thumbColor = '#FF453A',
}) => {
  const [width, setWidth] = useState(0);
  const TRACK_H = 58;
  const PAD = 4;
  const THUMB = TRACK_H - PAD * 2;
  const maxX = Math.max(1, width - THUMB - PAD * 2);

  const tx = useSharedValue(0);
  const crossedRef = React.useRef(false);

  const responder = React.useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderMove: (_e, g) => {
          const next = Math.max(0, Math.min(maxX, g.dx));
          tx.value = next;
          const past = next >= maxX * 0.82;
          if (past && !crossedRef.current) {
            crossedRef.current = true;
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
          } else if (!past && crossedRef.current) {
            crossedRef.current = false;
          }
        },
        onPanResponderRelease: (_e, g) => {
          if (g.dx >= maxX * 0.82) {
            tx.value = withTiming(maxX, { duration: 180 });
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
            onComplete();
            setTimeout(() => {
              tx.value = withTiming(0, { duration: 240 });
              crossedRef.current = false;
            }, 600);
          } else {
            tx.value = withTiming(0, { duration: 220 });
            crossedRef.current = false;
          }
        },
      }),
    [maxX, onComplete]
  );

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }],
  }));

  const labelStyle = useAnimatedStyle(() => ({
    opacity: Math.max(0, 1 - (tx.value / maxX) * 1.6),
  }));

  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={[styles.track, { height: TRACK_H, backgroundColor: trackColor }]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Animated.Text style={[styles.label, labelStyle]}>{label}</Animated.Text>
      <Animated.View
        {...responder.panHandlers}
        style={[
          styles.thumb,
          { width: THUMB, height: THUMB, borderRadius: THUMB / 2, backgroundColor: thumbColor },
          thumbStyle,
        ]}
      >
        <Phone size={20} color="#FFFFFF" strokeWidth={2.4} />
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  track: {
    borderRadius: RADIUS.pill,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 4,
    overflow: 'hidden',
  },
  label: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  thumb: {
    position: 'absolute',
    left: 4,
    top: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
