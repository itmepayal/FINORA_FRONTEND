import { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { Card } from "../../../components/ui";
import { useReducedMotion } from "../../../hooks/useReducedMotion";
import { colors, radius, sizes, spacing } from "../../../theme";

const DEVICE_NAME_WIDTHS = [152, 134, 164] as const;

export function SessionsSkeleton() {
  const reducedMotion = useReducedMotion();
  const pulse = useRef(new Animated.Value(reducedMotion ? 0.65 : 0.45)).current;

  useEffect(() => {
    if (reducedMotion) {
      pulse.setValue(0.65);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.9,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.45,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, reducedMotion]);

  const pulseStyle = { opacity: pulse };

  return (
    <>
      <Card style={{ paddingVertical: spacing.xs }}>
        {DEVICE_NAME_WIDTHS.map((nameWidth, idx, arr) => (
          <View
            key={idx}
            style={[
              s.row,
              idx === arr.length - 1 && { borderBottomWidth: 0 },
            ]}
          >
            <Animated.View style={[s.iconBox, pulseStyle]} />
            <View style={s.textCol}>
              <Animated.View style={[s.deviceLine, { width: nameWidth }, pulseStyle]} />
              <Animated.View style={[s.metaLineShort, pulseStyle]} />
              <Animated.View style={[s.metaLineLong, pulseStyle]} />
            </View>
            <Animated.View style={[s.revokePill, pulseStyle]} />
          </View>
        ))}
      </Card>

      <Animated.View style={[s.actionPlaceholder, pulseStyle]} />
    </>
  );
}

const s = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderSubtle,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.cardElevated,
  },
  textCol: {
    flex: 1,
    gap: 6,
  },
  deviceLine: {
    height: 16,
    borderRadius: radius.xs,
    backgroundColor: colors.cardElevated,
  },
  metaLineShort: {
    width: 112,
    height: 12,
    borderRadius: radius.xs,
    backgroundColor: colors.cardElevated,
  },
  metaLineLong: {
    width: 120,
    height: 12,
    borderRadius: radius.xs,
    backgroundColor: colors.cardElevated,
  },
  revokePill: {
    width: 68,
    height: 28,
    borderRadius: radius.pill,
    backgroundColor: colors.cardElevated,
  },
  actionPlaceholder: {
    height: sizes.button,
    borderRadius: radius.lg,
    backgroundColor: colors.cardElevated,
  },
});
