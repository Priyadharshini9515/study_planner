import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { RADIUS } from '../theme/theme';

export function ProgressBar({ percent = 0, color, height = 8 }) {
  const { colors } = useTheme();
  const clamped = Math.max(0, Math.min(100, Number(percent) || 0));
  const animatedPct = useRef(new Animated.Value(clamped)).current;

  useEffect(() => {
    Animated.timing(animatedPct, {
      toValue: clamped,
      duration: 450,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [animatedPct, clamped]);

  const widthInterpolated = animatedPct.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={[styles.track, { height, backgroundColor: colors.border }]}>
      <Animated.View
        style={[
          styles.fill,
          { width: widthInterpolated, backgroundColor: color || colors.primary, height },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    borderRadius: RADIUS.full,
    overflow: 'hidden',
  },
  fill: {
    borderRadius: RADIUS.full,
  },
});
