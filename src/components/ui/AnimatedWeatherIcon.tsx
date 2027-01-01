import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Line, Path } from 'react-native-svg';

interface AnimatedWeatherIconProps {
  code?: number;
  size?: number;
  isDark?: boolean;
}

/**
 * Calm, vector-crisp animated weather icon driven by Reanimated (GPU transform/opacity only).
 * Automatically honors reduced-motion preferences on iOS, Android, and Web.
 */
export const AnimatedWeatherIcon: React.FC<AnimatedWeatherIconProps> = ({
  code = 0,
  size = 28,
  isDark = false,
}) => {
  const reduced = useReducedMotion();
  const isClear = code === 0;
  const isPartly = code >= 1 && code <= 2;
  const isFog = code >= 45 && code <= 48;
  const isStorm = code >= 95;
  const isSnow = (code >= 71 && code <= 77) || (code >= 85 && code <= 86);
  const isRain =
    !isStorm && !isSnow && ((code >= 51 && code <= 67) || (code >= 80 && code <= 82));

  const spin = useSharedValue(0);
  const drift = useSharedValue(0);
  const drop1 = useSharedValue(0);
  const drop2 = useSharedValue(0);
  const bolt = useSharedValue(0);

  useEffect(() => {
    if (reduced) {
      spin.value = 0;
      drift.value = 0;
      drop1.value = 0;
      drop2.value = 0;
      bolt.value = 0;
      return;
    }

    if (isClear || isPartly) {
      spin.value = withRepeat(
        withTiming(360, { duration: 18000, easing: Easing.linear }),
        -1,
        false
      );
    }

    drift.value = withRepeat(
      withSequence(
        withTiming(2.2, { duration: 2400, easing: Easing.inOut(Easing.sin) }),
        withTiming(-2.2, { duration: 2400, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      true
    );

    if (isRain || isStorm || isSnow) {
      drop1.value = withRepeat(
        withSequence(
          withTiming(1, { duration: isSnow ? 1800 : 880, easing: Easing.linear }),
          withTiming(0, { duration: 0 })
        ),
        -1,
        false
      );
      drop2.value = withDelay(
        isSnow ? 900 : 440,
        withRepeat(
          withSequence(
            withTiming(1, { duration: isSnow ? 1800 : 880, easing: Easing.linear }),
            withTiming(0, { duration: 0 })
          ),
          -1,
          false
        )
      );
    }

    if (isStorm) {
      bolt.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 120 }),
          withTiming(0.15, { duration: 160 }),
          withTiming(0.95, { duration: 100 }),
          withTiming(0, { duration: 1800 })
        ),
        -1,
        false
      );
    }
  }, [isClear, isPartly, isRain, isStorm, isSnow, reduced]);

  const sunStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.value}deg` }],
  }));

  const cloudStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: drift.value }],
  }));

  const drop1Style = useAnimatedStyle(() => ({
    transform: [{ translateY: drop1.value * (size * 0.24) }],
    opacity: reduced ? 0.9 : 1 - drop1.value * 0.85,
  }));

  const drop2Style = useAnimatedStyle(() => ({
    transform: [{ translateY: drop2.value * (size * 0.24) }],
    opacity: reduced ? 0.9 : 1 - drop2.value * 0.85,
  }));

  const boltStyle = useAnimatedStyle(() => ({
    opacity: reduced ? 1 : 0.25 + bolt.value * 0.75,
  }));

  const cloudFill = isDark ? '#D1D1D6' : '#636366';
  const cloudBack = isDark ? '#8E8E93' : '#AEAEB2';
  const sunColor = '#FF9F0A';
  const rainColor = isDark ? '#64D2FF' : '#007AFF';
  const snowColor = isDark ? '#E5F2FF' : '#5AC8FA';

  if (isClear) {
    return (
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={[{ position: 'absolute', width: size, height: size }, sunStyle]}>
          <Svg width={size} height={size} viewBox="0 0 32 32">
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <Line
                key={deg}
                x1="16"
                y1="3.5"
                x2="16"
                y2="6.8"
                stroke={sunColor}
                strokeWidth="2.1"
                strokeLinecap="round"
                transform={`rotate(${deg} 16 16)`}
              />
            ))}
          </Svg>
        </Animated.View>
        <Svg width={size} height={size} viewBox="0 0 32 32">
          <Circle cx="16" cy="16" r="6.4" fill={sunColor} />
        </Svg>
      </View>
    );
  }

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {isPartly && (
        <Animated.View style={[{ position: 'absolute', width: size, height: size }, sunStyle]}>
          <Svg width={size} height={size} viewBox="0 0 32 32">
            <Circle cx="20.5" cy="10.5" r="4.8" fill={sunColor} />
          </Svg>
        </Animated.View>
      )}

      <Animated.View style={[{ position: 'absolute', width: size, height: size }, cloudStyle]}>
        <Svg width={size} height={size} viewBox="0 0 32 32">
          <Path
            d="M9.5 21.5h13a4.5 4.5 0 0 0 .4-8.98 6.2 6.2 0 0 0-11.9-1.45 4.2 4.2 0 0 0-1.5 10.43Z"
            fill={isStorm ? cloudBack : cloudFill}
          />
        </Svg>
      </Animated.View>

      {isFog && (
        <Animated.View style={[{ position: 'absolute', width: size, height: size }, cloudStyle]}>
          <Svg width={size} height={size} viewBox="0 0 32 32">
            <Line x1="6" y1="24" x2="26" y2="24" stroke={cloudBack} strokeWidth="2" strokeLinecap="round" />
            <Line x1="9" y1="27.5" x2="23" y2="27.5" stroke={cloudBack} strokeWidth="2" strokeLinecap="round" />
          </Svg>
        </Animated.View>
      )}

      {(isRain || isStorm) && (
        <>
          <Animated.View style={[{ position: 'absolute', width: size, height: size }, drop1Style]}>
            <Svg width={size} height={size} viewBox="0 0 32 32">
              <Line x1="11" y1="22" x2="9.6" y2="25.8" stroke={rainColor} strokeWidth="2" strokeLinecap="round" />
              <Line x1="21" y1="22" x2="19.6" y2="25.8" stroke={rainColor} strokeWidth="2" strokeLinecap="round" />
            </Svg>
          </Animated.View>
          <Animated.View style={[{ position: 'absolute', width: size, height: size }, drop2Style]}>
            <Svg width={size} height={size} viewBox="0 0 32 32">
              <Line x1="16" y1="22" x2="14.6" y2="25.8" stroke={rainColor} strokeWidth="2" strokeLinecap="round" />
            </Svg>
          </Animated.View>
        </>
      )}

      {isSnow && (
        <>
          <Animated.View style={[{ position: 'absolute', width: size, height: size }, drop1Style]}>
            <Svg width={size} height={size} viewBox="0 0 32 32">
              <Circle cx="11" cy="23.5" r="1.6" fill={snowColor} />
              <Circle cx="21" cy="23.5" r="1.6" fill={snowColor} />
            </Svg>
          </Animated.View>
          <Animated.View style={[{ position: 'absolute', width: size, height: size }, drop2Style]}>
            <Svg width={size} height={size} viewBox="0 0 32 32">
              <Circle cx="16" cy="23.5" r="1.7" fill={snowColor} />
            </Svg>
          </Animated.View>
        </>
      )}

      {isStorm && (
        <Animated.View style={[{ position: 'absolute', width: size, height: size }, boltStyle]}>
          <Svg width={size} height={size} viewBox="0 0 32 32">
            <Path d="M17.5 16.5l-3.8 6h3.2l-1.6 5.5 5-6.8h-3.4l.6-4.7Z" fill="#FFD60A" />
          </Svg>
        </Animated.View>
      )}
    </View>
  );
};

export function weatherLabel(code = 0): string {
  if (code === 0) return 'Clear';
  if (code <= 2) return 'Partly cloudy';
  if (code === 3) return 'Overcast';
  if (code <= 48) return 'Fog';
  if (code <= 57) return 'Drizzle';
  if (code <= 67) return 'Rain';
  if (code <= 77) return 'Snow';
  if (code <= 82) return 'Showers';
  if (code <= 86) return 'Snow showers';
  if (code >= 95) return 'Thunderstorm';
  return 'Cloudy';
}
