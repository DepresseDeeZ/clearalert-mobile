import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

interface AnimatedStatusDotProps {
  color: string;
  size?: number;
  active?: boolean;
}

// Calm breathing indicator adapted from beUI Native motion language.
export const AnimatedStatusDot: React.FC<AnimatedStatusDotProps> = ({
  color,
  size = 8,
  active = true,
}) => {
  const reduced = useReducedMotion();
  const pulse = useSharedValue(1);
  const opacity = useSharedValue(0.45);

  useEffect(() => {
    if (!active || reduced) {
      pulse.value = 1;
      opacity.value = 0;
      return;
    }
    pulse.value = withRepeat(
      withSequence(withTiming(2.1, { duration: 1100 }), withTiming(1, { duration: 0 })),
      -1,
      false
    );
    opacity.value = withRepeat(
      withSequence(withTiming(0, { duration: 1100 }), withTiming(0.45, { duration: 0 })),
      -1,
      false
    );
  }, [active, reduced]);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
    opacity: opacity.value,
  }));

  return (
    <View style={{ width: size * 2, height: size * 2, alignItems: 'center', justifyContent: 'center' }}>
      {active && !reduced && (
        <Animated.View
          style={[
            {
              position: 'absolute',
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: color,
            },
            ringStyle,
          ]}
        />
      )}
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        }}
      />
    </View>
  );
};
