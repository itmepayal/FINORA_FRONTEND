import { type ComponentProps, type ReactNode } from "react";
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { SairaText as Text } from "../SairaText";
import { AnimatedPressable } from "../animations/AnimatedPressable";
import {
  colors,
  gradientDirections,
  gradients,
  radius,
  sizes,
  spacing,
  typography,
} from "../../theme";

export function Action({
  title,
  onPress,
  secondary = false,
  icon,
  disabled = false,
  loading = false,
  destructive = false,
  style,
}: {
  title: string;
  onPress: () => void;
  secondary?: boolean;
  icon?: ReactNode;
  disabled?: boolean;
  loading?: boolean;
  destructive?: boolean;
  /** Layout overrides, e.g. `{ flex: 1 }` when two buttons share a row. */
  style?: StyleProp<ViewStyle>;
}) {
  const unavailable = disabled || loading;
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: unavailable, busy: loading }}
      disabled={unavailable}
      onPress={onPress}
      style={({ pressed }) => [
        s.action,
        secondary && s.secondary,
        destructive && s.dangerAction,
        unavailable && s.actionDisabled,
        pressed && s.pressed,
        style,
      ]}
    >
      {!secondary ? (
        <LinearGradient
          pointerEvents="none"
          colors={destructive ? gradients.danger : gradients.primary}
          {...(destructive
            ? gradientDirections.danger
            : gradientDirections.primary)}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      {icon}
      <Text
        style={[
          s.actionText,
          secondary && s.secondaryText,
          destructive && (secondary ? s.secondaryDangerText : s.dangerText),
        ]}
      >
        {loading ? "Please wait…" : title}
      </Text>
    </AnimatedPressable>
  );
}

export function GradientButton(
  props: Omit<ComponentProps<typeof Action>, "secondary" | "destructive">,
) {
  return <Action {...props} />;
}

export function OutlineButton(
  props: Omit<ComponentProps<typeof Action>, "destructive">,
) {
  return <Action {...props} secondary />;
}

export function Chip({
  text,
  active = false,
  onPress,
}: {
  text: string;
  active?: boolean;
  onPress?: () => void;
}) {
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={text}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => [
        s.chip,
        active && s.chipActive,
        pressed && s.pressed,
      ]}
    >
      {active ? (
        <LinearGradient
          pointerEvents="none"
          colors={gradients.primary}
          {...gradientDirections.primary}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      <Text style={[s.chipText, active && s.chipTextActive]}>{text}</Text>
    </AnimatedPressable>
  );
}

const s = StyleSheet.create({
  pressed: { opacity: 0.8 },
  action: {
    minHeight: sizes.button,
    borderRadius: radius.button,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    overflow: "hidden",
  },
  actionText: {
    color: colors.onPrimary,
    textAlign: "center",
    flexShrink: 1,
    ...typography.button,
  },
  actionDisabled: { opacity: 0.55 },
  secondary: {
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.borderActive,
  },
  secondaryText: { color: colors.primary },
  dangerAction: { backgroundColor: colors.expenseCard },
  dangerText: { color: colors.expense },
  secondaryDangerText: { color: colors.text },
  chip: {
    minHeight: sizes.touchTarget,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.cardElevated,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    overflow: "hidden",
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: { color: colors.textSecondary, ...typography.chip },
  chipTextActive: { color: colors.onPrimary },
});
