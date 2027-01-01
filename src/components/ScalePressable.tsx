import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Pressable, PressableProps, StyleProp, StyleSheet, ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';
import { MOTION } from '../lib/theme';

interface ScalePressableProps extends PressableProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  haptic?: boolean;
}

export const ScalePressable: React.FC<ScalePressableProps> = ({
  children,
  style,
  haptic = true,
  onPressIn,
  onPressOut,
  onPress,
  disabled,
  ...rest
}) => {
  const scale = useRef(new Animated.Value(1)).current;
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => sub.remove();
  }, []);

  // Forward layout sizing props (flex, width, alignSelf) to outer Pressable so
  // flex-row tab bars and button groups distribute evenly on both native and web.
  const flat = StyleSheet.flatten(style) || {};
  const outerStyle: ViewStyle = {
    ...(flat.flex !== undefined ? { flex: flat.flex } : {}),
    ...(flat.width !== undefined ? { width: flat.width } : {}),
    ...(flat.alignSelf !== undefined ? { alignSelf: flat.alignSelf } : {}),
    ...(flat.marginTop !== undefined ? { marginTop: flat.marginTop } : {}),
    ...(flat.marginBottom !== undefined ? { marginBottom: flat.marginBottom } : {}),
  };

  const handleIn = (e: any) => {
    if (!disabled && !reduceMotion) {
      Animated.timing(scale, {
        toValue: MOTION.pressScale,
        duration: MOTION.pressMs,
        useNativeDriver: true,
      }).start();
    }
    onPressIn?.(e);
  };

  const handleOut = (e: any) => {
    if (!reduceMotion) {
      Animated.spring(scale, {
        toValue: 1,
        speed: 28,
        bounciness: 0,
        useNativeDriver: true,
      }).start();
    }
    onPressOut?.(e);
  };

  const handlePress = (e: any) => {
    if (haptic && !disabled) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    onPress?.(e);
  };

  return (
    <Pressable
      disabled={disabled}
      onPressIn={handleIn}
      onPressOut={handleOut}
      onPress={handlePress}
      style={outerStyle}
      {...rest}
    >
      <Animated.View
        style={[
          style,
          { flex: undefined, marginTop: undefined, marginBottom: undefined, width: outerStyle.flex ? '100%' : flat.width },
          reduceMotion ? undefined : { transform: [{ scale }] },
        ]}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
};
