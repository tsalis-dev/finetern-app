import React, { useEffect, useRef } from 'react';
import { Animated } from 'react-native';
import useReduceMotion from '../../hooks/useReduceMotion';

export default function FadeInView({ children, delay = 0, duration = 220, distance = 8, style }) {
  const reducedMotion = useReduceMotion();
  const opacity = useRef(new Animated.Value(reducedMotion ? 1 : 0)).current;
  const translateY = useRef(new Animated.Value(reducedMotion ? 0 : distance)).current;

  useEffect(() => {
    if (reducedMotion) {
      opacity.setValue(1);
      translateY.setValue(0);
      return undefined;
    }
    const animation = Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration, delay, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration, delay, useNativeDriver: true }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [delay, duration, opacity, reducedMotion, translateY]);

  return <Animated.View style={[{ opacity, transform: [{ translateY }] }, style]}>
    {children}
  </Animated.View>;
}
