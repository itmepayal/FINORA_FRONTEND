import type { ComponentProps, ReactNode } from "react";
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { Action } from "../ui";
import { SairaText as Text } from "../SairaText";
import { AnimatedPressable } from "../animations/AnimatedPressable";
import { colors, radius, sizes, spacing, typography } from "../../theme";

type BaseActionProps = Omit<
  ComponentProps<typeof Action>,
  "secondary" | "destructive"
>;

export function PrimaryButton(props: BaseActionProps) {
  return <Action {...props} />;
}

export function SecondaryButton(props: BaseActionProps) {
  return <Action {...props} secondary />;
}

export function DangerButton(
  props: Omit<ComponentProps<typeof Action>, "destructive">,
) {
  return <Action {...props} destructive />;
}

export interface GhostButtonProps {
  title: string;
  onPress: () => void;
  icon?: ReactNode;
  disabled?: boolean;
  align?: "left" | "center" | "right";
  style?: StyleProp<ViewStyle>;
}

export function GhostButton({
  title,
  onPress,
  icon,
  disabled = false,
  align = "center",
  style,
}: GhostButtonProps) {
  const alignSelf =
    align === "left" ? "flex-start" : align === "right" ? "flex-end" : "center";

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [
        styles.ghost,
        { alignSelf },
        align !== "center" && styles.ghostFlush,
        disabled && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}
    >
      {icon}
      <Text style={styles.ghostText}>{title}</Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  ghost: {
    minHeight: sizes.touchTarget,
    borderRadius: radius.button,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  ghostFlush: {
    paddingHorizontal: 0,
  },
  ghostText: {
    color: colors.primary,
    ...typography.button,
  },
  disabled: {
    opacity: 0.55,
  },
  pressed: {
    opacity: 0.78,
  },
});
