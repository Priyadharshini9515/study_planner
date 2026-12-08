import React, { useCallback, useContext, useEffect, useRef } from 'react';
import { Animated, Easing, Platform } from 'react-native';
import { NavigationContext } from '@react-navigation/native';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export function FadeInView({
  children,
  delay = 0,
  duration = 420,
  offsetY = 18,
  style,
}) {
  const navigation = useContext(NavigationContext);
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(offsetY)).current;
  const scale = useRef(new Animated.Value(0.97)).current;

  const runEntrance = useCallback(() => {
    opacity.setValue(0);
    translateY.setValue(offsetY);
    scale.setValue(0.97);

    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        delay,
        speed: 14,
        bounciness: 6,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(scale, {
        toValue: 1,
        delay,
        speed: 14,
        bounciness: 5,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();
  }, [delay, duration, offsetY, opacity, scale, translateY]);

  useEffect(() => {
    runEntrance();
    if (!navigation || typeof navigation.addListener !== 'function') {
      return undefined;
    }
    const unsubscribe = navigation.addListener('focus', () => {
      runEntrance();
    });
    return unsubscribe;
  }, [navigation, runEntrance]);

  return (
    <Animated.View style={[style, { opacity, transform: [{ translateY }, { scale }] }]}>
      {children}
    </Animated.View>
  );
}
