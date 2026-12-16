import { useEffect, useState } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { useReducedMotion } from "../../hooks/useReducedMotion";
import { colors, gradientDirections, gradients, radius } from "../../theme";
import { motion } from "../../animations/config";

export function Progress({
  value,
  color = colors.primary,
}: {
  value: number;
  color?: string;
}) {
  const percent = Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;
  const [animatedPercent] = useState(() => new Animated.Value(0));
  const reducedMotion = useReducedMotion();
  const fillColors =
    color === colors.primary ? gradients.progress : ([color, color] as const);

  useEffect(() => {
    if (reducedMotion) {
      animatedPercent.setValue(percent);
      return;
    }
    const animation = Animated.timing(animatedPercent, {
      toValue: percent,
      duration: motion.progress.duration,
      useNativeDriver: false,
    });
    animation.start();
    return () => animation.stop();
  }, [animatedPercent, percent, reducedMotion]);

  const width = animatedPercent.interpolate({
    inputRange: [0, 100],
    outputRange: ["0%", "100%"],
    extrapolate: "clamp",
  });

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(percent) }}
      style={s.progress}
    >
      <Animated.View style={[s.progressFill, { width }]}>
        <LinearGradient
          colors={fillColors}
          {...gradientDirections.primary}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
}

export const ProgressBar = Progress;

const s = StyleSheet.create({
  progress: {
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.skeleton,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: radius.pill,
    overflow: "hidden",
  },
});
