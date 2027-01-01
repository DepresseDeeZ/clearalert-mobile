import React, { useRef } from 'react';
import { Animated, Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';
import { THEME } from '../lib/theme';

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

  const handleIn = (e: any) => {
    if (!disabled) {
      Animated.timing(scale, {
        toValue: THEME.pressScale,
        duration: THEME.pressMs,
        useNativeDriver: true,
      }).start();
    }
    onPressIn?.(e);
  };

  const handleOut = (e: any) => {
    Animated.spring(scale, {
      toValue: 1,
      speed: 28,
      bounciness: 0, // exact better-ui rule: bounce 0
      useNativeDriver: true,
    }).start();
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
      {...rest}
    >
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
};
