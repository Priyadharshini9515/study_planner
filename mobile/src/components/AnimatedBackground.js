import React, { useEffect, useRef } from 'react';
import { Animated, Dimensions, Easing, Platform, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

export function AnimatedBackground({ variant = 'default', intense = false }) {
  const { colors, isDark } = useTheme();

  const driftA = useRef(new Animated.Value(0)).current;
  const driftB = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const twinkle = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loopA = Animated.loop(
      Animated.sequence([
        Animated.timing(driftA, {
          toValue: 1,
          duration: 3800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(driftA, {
          toValue: 0,
          duration: 3800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );

    const loopB = Animated.loop(
      Animated.sequence([
        Animated.timing(driftB, {
          toValue: 1,
          duration: 4600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(driftB, {
          toValue: 0,
          duration: 4600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );

    const spinLoop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 14000,
        easing: Easing.linear,
        useNativeDriver: USE_NATIVE_DRIVER,
      })
    );

    const twinkleLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(twinkle, {
          toValue: 1,
          duration: 1600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(twinkle, {
          toValue: 0,
          duration: 1600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );

    loopA.start();
    loopB.start();
    pulseLoop.start();
    spinLoop.start();
    twinkleLoop.start();

    return () => {
      loopA.stop();
      loopB.stop();
      pulseLoop.stop();
      spinLoop.stop();
      twinkleLoop.stop();
    };
  }, [driftA, driftB, pulse, spin, twinkle]);

  const orb1Y = driftA.interpolate({ inputRange: [0, 1], outputRange: [0, 34] });
  const orb1X = driftA.interpolate({ inputRange: [0, 1], outputRange: [0, -24] });
  const orb2Y = driftB.interpolate({ inputRange: [0, 1], outputRange: [0, -36] });
  const orb2X = driftB.interpolate({ inputRange: [0, 1], outputRange: [0, 22] });
  const scalePulse = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1.18] });
  const iconFloatY = driftA.interpolate({ inputRange: [0, 1], outputRange: [-10, 14] });
  const spinDeg = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const reverseSpinDeg = spin.interpolate({ inputRange: [0, 1], outputRange: ['360deg', '0deg'] });
  const starOpacityA = twinkle.interpolate({ inputRange: [0, 1], outputRange: [0.22, 0.78] });
  const starOpacityB = twinkle.interpolate({ inputRange: [0, 1], outputRange: [0.75, 0.2] });

  const isHero = variant === 'hero';
  const primaryColor = isHero && !isDark ? '#FFFFFF' : colors.primary;
  const secondaryColor = isHero && !isDark ? '#DDD6FE' : colors.accentRed;

  const orbPrimaryOpacity = intense ? 0.34 : isHero ? 0.26 : isDark ? 0.24 : 0.22;
  const orbSecondaryOpacity = intense ? 0.28 : isHero ? 0.22 : isDark ? 0.22 : 0.16;

  return (
    <View style={styles.container} pointerEvents="none">
      {/* Visible glowing ambient orbs */}
      <Animated.View
        style={[
          styles.orbTopRight,
          {
            backgroundColor: primaryColor,
            opacity: orbPrimaryOpacity,
            transform: [{ translateY: orb1Y }, { translateX: orb1X }, { scale: scalePulse }],
          },
        ]}
      />

      <Animated.View
        style={[
          styles.orbBottomLeft,
          {
            backgroundColor: secondaryColor,
            opacity: orbSecondaryOpacity,
            transform: [{ translateY: orb2Y }, { translateX: orb2X }, { scale: scalePulse }],
          },
        ]}
      />

      <Animated.View
        style={[
          styles.orbMidRight,
          {
            backgroundColor: primaryColor,
            opacity: orbSecondaryOpacity * 0.85,
            transform: [{ translateY: orb2Y }, { scale: scalePulse }],
          },
        ]}
      />

      {/* Rotating dashed orbital ring */}
      <Animated.View
        style={[
          styles.orbitRing,
          {
            borderColor: isHero && !isDark ? 'rgba(255,255,255,0.34)' : `${primaryColor}55`,
            transform: [{ rotate: spinDeg }],
          },
        ]}
      >
        <View style={[styles.orbitDot, { backgroundColor: primaryColor }]} />
        <View style={[styles.orbitDotSecondary, { backgroundColor: secondaryColor }]} />
      </Animated.View>

      {/* Secondary counter-rotating ring */}
      <Animated.View
        style={[
          styles.orbitRingBottom,
          {
            borderColor: isHero && !isDark ? 'rgba(255,255,255,0.25)' : `${secondaryColor}48`,
            transform: [{ rotate: reverseSpinDeg }],
          },
        ]}
      >
        <View style={[styles.orbitDot, { backgroundColor: secondaryColor }]} />
      </Animated.View>

      {/* Floating study icons & twinkling sparkles */}
      <Animated.View
        style={[
          styles.floatingIcon1,
          {
            opacity: starOpacityA,
            transform: [{ translateY: iconFloatY }, { rotate: '-12deg' }],
          },
        ]}
      >
        <Ionicons name="sparkles" size={20} color={primaryColor} />
      </Animated.View>

      <Animated.View
        style={[
          styles.floatingIcon2,
          {
            opacity: starOpacityB,
            transform: [{ translateY: orb2Y }, { rotate: '14deg' }],
          },
        ]}
      >
        <Ionicons name="book-outline" size={22} color={secondaryColor} />
      </Animated.View>

      <Animated.View
        style={[
          styles.floatingIcon3,
          {
            opacity: starOpacityA,
            transform: [{ translateY: orb1Y }],
          },
        ]}
      >
        <Ionicons name="star" size={14} color={primaryColor} />
      </Animated.View>

      <Animated.View
        style={[
          styles.sparkleDot1,
          { backgroundColor: primaryColor, opacity: starOpacityB, transform: [{ scale: scalePulse }] },
        ]}
      />
      <Animated.View
        style={[
          styles.sparkleDot2,
          { backgroundColor: secondaryColor, opacity: starOpacityA, transform: [{ scale: scalePulse }] },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
    zIndex: 0,
  },
  orbTopRight: {
    position: 'absolute',
    top: 12,
    right: -30,
    width: 190,
    height: 190,
    borderRadius: 95,
  },
  orbBottomLeft: {
    position: 'absolute',
    bottom: 64,
    left: -35,
    width: 185,
    height: 185,
    borderRadius: 92.5,
  },
  orbMidRight: {
    position: 'absolute',
    top: Math.round(SCREEN_H * 0.44),
    right: 16,
    width: 110,
    height: 110,
    borderRadius: 55,
  },
  orbitRing: {
    position: 'absolute',
    top: 72,
    left: 14,
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 1.5,
    borderStyle: 'dashed',
  },
  orbitRingBottom: {
    position: 'absolute',
    bottom: 92,
    right: 22,
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 1.5,
    borderStyle: 'dashed',
  },
  orbitDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    position: 'absolute',
    top: -5,
    left: '50%',
  },
  orbitDotSecondary: {
    width: 8,
    height: 8,
    borderRadius: 4,
    position: 'absolute',
    bottom: -4,
    left: '48%',
  },
  floatingIcon1: {
    position: 'absolute',
    top: 44,
    left: Math.round(SCREEN_W * 0.58),
  },
  floatingIcon2: {
    position: 'absolute',
    bottom: 180,
    left: 24,
  },
  floatingIcon3: {
    position: 'absolute',
    top: Math.round(SCREEN_H * 0.34),
    left: Math.round(SCREEN_W * 0.78),
  },
  sparkleDot1: {
    position: 'absolute',
    top: Math.round(SCREEN_H * 0.25),
    left: Math.round(SCREEN_W * 0.38),
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  sparkleDot2: {
    position: 'absolute',
    bottom: 240,
    right: Math.round(SCREEN_W * 0.3),
    width: 9,
    height: 9,
    borderRadius: 4.5,
  },
});
