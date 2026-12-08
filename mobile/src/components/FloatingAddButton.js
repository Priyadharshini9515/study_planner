import React, { useRef } from 'react';
import { Animated, Platform, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export function FloatingAddButton({ onPress }) {
  const { colors } = useTheme();
  const scale = useRef(new Animated.Value(1)).current;

  function animateTo(toValue) {
    Animated.spring(scale, {
      toValue,
      useNativeDriver: USE_NATIVE_DRIVER,
      speed: 28,
      bounciness: 8,
    }).start();
  }

  return (
    <Animated.View style={[styles.wrap, { transform: [{ scale }] }]}>
      <TouchableOpacity
        style={[
          styles.fab,
          { backgroundColor: colors.primary, shadowColor: colors.primaryDark },
        ]}
        onPress={onPress}
        onPressIn={() => animateTo(0.9)}
        onPressOut={() => animateTo(1)}
        activeOpacity={0.9}
      >
        <Ionicons name="add" size={28} color="#FFFFFF" />
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    zIndex: 10,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
});
