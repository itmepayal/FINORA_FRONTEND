import { useEffect, useState } from "react";
import { Animated, Pressable, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SairaText as Text } from "../../../components/SairaText";
import { useReducedMotion } from "../../../hooks/useReducedMotion";
import { usePalette } from "../../../theme/usePalette";
import { gradientDirections, gradients } from "../../../theme";
import { ACTIVITY_EASE, SEGMENT_PADDING, styles } from "../activityStyles";
import type { Scope } from "../activityUtils";

export function ActivitySegmented({ value, onChange }: { value: Scope; onChange: (value: Scope) => void }) {
  const { colors } = usePalette();
  const reducedMotion = useReducedMotion();
  const [width, setWidth] = useState(0);
  const [position] = useState(() => new Animated.Value(value === "day" ? 0 : 1));
  const itemWidth = width > 0 ? (width - SEGMENT_PADDING * 2) / 2 : 0;

  useEffect(() => {
    if (reducedMotion) {
      position.setValue(value === "day" ? 0 : 1);
      return;
    }
    const animation = Animated.timing(position, { toValue: value === "day" ? 0 : 1, duration: 220, easing: ACTIVITY_EASE, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [position, reducedMotion, value]);

  const onLayout = (event: LayoutChangeEvent) => {
    const next = event.nativeEvent.layout.width;
    if (next !== width) setWidth(next);
  };

  return (
    <View onLayout={onLayout} style={styles.segment}>
      {itemWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.segmentIndicator, { width: itemWidth, transform: [{ translateX: position.interpolate({ inputRange: [0, 1], outputRange: [0, itemWidth] }) }] }]}
        >
          <LinearGradient colors={gradients.primary} {...gradientDirections.primary} style={StyleSheet.absoluteFill} />
        </Animated.View>
      ) : null}
      {(["day", "month"] as const).map((item, index) => {
        const label = item === "day" ? "Selected day" : "Whole month";
        const activeOpacity = position.interpolate({ inputRange: [0, 1], outputRange: index === 0 ? [1, 0] : [0, 1] });
        const idleOpacity = position.interpolate({ inputRange: [0, 1], outputRange: index === 0 ? [0, 1] : [1, 0] });
        return (
          <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: value === item }} onPress={() => onChange(item)} style={styles.segmentItem}>
            <Animated.View pointerEvents="none" style={[styles.segmentLayer, { opacity: idleOpacity }]}>
              <Text style={[styles.segmentText, { color: colors.textMuted }]}>{label}</Text>
            </Animated.View>
            <Animated.View pointerEvents="none" style={[styles.segmentLayer, { opacity: activeOpacity }]}>
              <Text style={[styles.segmentText, { color: colors.onPrimary }]}>{label}</Text>
            </Animated.View>
          </Pressable>
        );
      })}
    </View>
  );
}
