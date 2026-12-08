import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';

export function CircularProgress({
  size = 210,
  strokeWidth = 12,
  percent = 0,
  color,
  trackColor,
  children,
}) {
  const { colors } = useTheme();
  const activeColor = color || colors.primary;
  const activeTrack = trackColor || colors.border;
  const clamped = Math.max(0, Math.min(100, Number(percent) || 0));
  const half = size / 2;
  const firstHalfDeg = Math.min(clamped, 50) * 3.6;
  const secondHalfDeg = Math.max(0, clamped - 50) * 3.6;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <View
        style={[
          styles.ring,
          {
            width: size,
            height: size,
            borderRadius: half,
            borderWidth: strokeWidth,
            borderColor: activeTrack,
          },
        ]}
      />

      <View style={[styles.halfClip, { width: half, height: size, left: half }]}>
        <View
          style={[
            styles.halfCircleContainer,
            {
              width: size,
              height: size,
              left: -half,
              transform: [{ rotate: `${firstHalfDeg}deg` }],
            },
          ]}
        >
          <View
            style={[
              styles.halfArc,
              {
                width: size,
                height: size,
                borderRadius: half,
                borderWidth: strokeWidth,
                borderColor: activeColor,
                borderLeftColor: 'transparent',
                borderBottomColor: 'transparent',
                transform: [{ rotate: '-45deg' }],
              },
            ]}
          />
        </View>
      </View>

      {clamped > 50 ? (
        <View style={[styles.halfClip, { width: half, height: size, left: 0 }]}>
          <View
            style={[
              styles.halfCircleContainer,
              {
                width: size,
                height: size,
                left: 0,
                transform: [{ rotate: `${secondHalfDeg}deg` }],
              },
            ]}
          >
            <View
              style={[
                styles.halfArc,
                {
                  width: size,
                  height: size,
                  borderRadius: half,
                  borderWidth: strokeWidth,
                  borderColor: activeColor,
                  borderRightColor: 'transparent',
                  borderTopColor: 'transparent',
                  transform: [{ rotate: '-45deg' }],
                },
              ]}
            />
          </View>
        </View>
      ) : null}

      <View
        style={[
          styles.inner,
          {
            width: size - strokeWidth * 2.4,
            height: size - strokeWidth * 2.4,
            borderRadius: half,
          },
        ]}
      >
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center', position: 'relative' },
  ring: { position: 'absolute' },
  halfClip: { position: 'absolute', top: 0, overflow: 'hidden' },
  halfCircleContainer: { position: 'absolute', top: 0 },
  halfArc: { position: 'absolute', top: 0, left: 0 },
  inner: { alignItems: 'center', justifyContent: 'center' },
});
