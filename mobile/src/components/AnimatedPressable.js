import React, { useRef } from 'react';
import { Animated, Platform, TouchableOpacity } from 'react-native';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export function AnimatedPressable({
  children,
  onPress,
  style,
  activeScale = 0.96,
  disabled = false,
}) {
  const scale = useRef(new Animated.Value(1)).current;

  function animateTo(target) {
    Animated.spring(scale, {
      toValue: target,
      speed: 32,
      bounciness: 8,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }

  return (
    <Animated.View style={[style, { transform: [{ scale }] }]}>
      <TouchableOpacity
        activeOpacity={0.9}
        disabled={disabled}
        onPress={onPress}
        onPressIn={() => animateTo(activeScale)}
        onPressOut={() => animateTo(1)}
        style={{ width: '100%' }}
      >
        {children}
      </TouchableOpacity>
    </Animated.View>
  );
}
