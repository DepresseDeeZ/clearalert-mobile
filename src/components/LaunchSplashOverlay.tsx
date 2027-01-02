import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface LaunchSplashOverlayProps {
  onFinish: () => void;
}

export const LaunchSplashOverlay: React.FC<LaunchSplashOverlayProps> = ({ onFinish }) => {
  const insets = useSafeAreaInsets();
  const finishedRef = useRef(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  const containerOpacity = useRef(new Animated.Value(1)).current;
  const containerScale = useRef(new Animated.Value(1)).current;
  const logoScale = useRef(new Animated.Value(0.82)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const ring1 = useRef(new Animated.Value(0)).current;
  const ring2 = useRef(new Animated.Value(0)).current;
  const footerOpacity = useRef(new Animated.Value(0)).current;
  const footerY = useRef(new Animated.Value(16)).current;
  const barProgress = useRef(new Animated.Value(0)).current;

  const dismiss = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    Animated.parallel([
      Animated.timing(containerOpacity, {
        toValue: 0,
        duration: 360,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(containerScale, {
        toValue: 1.03,
        duration: 360,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => onFinish());
  };

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (active) setReduceMotion(enabled);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      logoScale.setValue(1);
      logoOpacity.setValue(1);
      footerOpacity.setValue(1);
      footerY.setValue(0);
      barProgress.setValue(1);
      const t = setTimeout(dismiss, 900);
      return () => clearTimeout(t);
    }

    Animated.parallel([
      Animated.spring(logoScale, {
        toValue: 1,
        friction: 7,
        tension: 48,
        useNativeDriver: true,
      }),
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.delay(180),
        Animated.parallel([
          Animated.timing(footerOpacity, {
            toValue: 1,
            duration: 480,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(footerY, {
            toValue: 0,
            duration: 480,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
      ]),
      Animated.timing(barProgress, {
        toValue: 1,
        duration: 1850,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    const makePulse = (val: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(val, {
            toValue: 1,
            duration: 1800,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(val, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ])
      );

    const pulseA = makePulse(ring1, 0);
    const pulseB = makePulse(ring2, 900);
    pulseA.start();
    pulseB.start();

    const autoTimer = setTimeout(dismiss, 2100);
    return () => {
      clearTimeout(autoTimer);
      pulseA.stop();
      pulseB.stop();
    };
  }, [reduceMotion]);

  const ringStyle = (val: Animated.Value, borderColor: string) => ({
    borderColor,
    opacity: val.interpolate({
      inputRange: [0, 0.25, 1],
      outputRange: [0, 0.45, 0],
    }),
    transform: [
      {
        scale: val.interpolate({
          inputRange: [0, 1],
          outputRange: [0.95, 1.85],
        }),
      },
    ],
  });

  return (
    <Animated.View
      style={[
        styles.overlay,
        {
          opacity: containerOpacity,
          transform: [{ scale: containerScale }],
        },
      ]}
    >
      <StatusBar style="light" />
      <Pressable style={styles.pressable} onPress={dismiss} accessibilityLabel="Skip launch animation">
        <View style={styles.center}>
          <Animated.View style={[styles.ring, ringStyle(ring1, 'rgba(255,255,255,0.22)')]} />
          <Animated.View style={[styles.ring, ringStyle(ring2, 'rgba(239,68,68,0.42)')]} />
          <Animated.View
            style={[
              styles.logoWrap,
              {
                opacity: logoOpacity,
                transform: [{ scale: logoScale }],
              },
            ]}
          >
            <Image
              source={require('../../assets/icon.png')}
              style={styles.logo}
              resizeMode="cover"
            />
          </Animated.View>
        </View>

        <Animated.View
          style={[
            styles.footer,
            {
              paddingBottom: Math.max(insets.bottom, 24) + 28,
              opacity: footerOpacity,
              transform: [{ translateY: footerY }],
            },
          ]}
        >
          <Text style={styles.brand}>ClearAlert</Text>
          <Text style={styles.tagline}>OFFICIAL WARNINGS · CLEAR ACTION</Text>
          <View style={styles.track}>
            <Animated.View
              style={[
                styles.trackFill,
                {
                  transform: [
                    {
                      scaleX: barProgress,
                    },
                  ],
                },
              ]}
            />
          </View>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#09090B',
    zIndex: 9999,
    elevation: 999,
  },
  pressable: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    width: 176,
    height: 176,
    borderRadius: 88,
    borderWidth: 1.5,
  },
  logoWrap: {
    width: 164,
    height: 164,
    borderRadius: 36,
    overflow: 'hidden',
    backgroundColor: '#09090B',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  footer: {
    alignItems: 'center',
    gap: 8,
  },
  brand: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.6,
    color: '#FAFAFA',
  },
  tagline: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1.8,
    color: '#71717A',
  },
  track: {
    marginTop: 12,
    width: 96,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.10)',
    overflow: 'hidden',
  },
  trackFill: {
    width: '100%',
    height: '100%',
    backgroundColor: '#EF4444',
    transformOrigin: 'left',
  },
});
