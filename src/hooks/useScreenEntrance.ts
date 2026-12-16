import { useCallback, useEffect, useRef, useState } from "react";
import { Animated } from "react-native";
import { useFocusEffect } from "expo-router";
import { motion } from "../animations/config";
import { useReducedMotion } from "./useReducedMotion";

export function useScreenEntrance() {
  const [progress] = useState(() => new Animated.Value(1));
  const reducedMotion = useReducedMotion();
  const reducedMotionRef = useRef(reducedMotion);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  useFocusEffect(
    useCallback(() => {
      if (reducedMotionRef.current) {
        progress.setValue(1);
        return;
      }

      progress.setValue(0);
      const animation = Animated.timing(progress, {
        toValue: 1,
        duration: motion.screenEnter.duration,
        useNativeDriver: true,
      });
      animation.start();
      return () => animation.stop();
    }, [progress]),
  );

  return {
    opacity: progress,
    transform: [
      {
        translateY: progress.interpolate({
          inputRange: [0, 1],
          outputRange: [motion.screenEnter.offsetY, 0],
        }),
      },
    ],
  };
}
