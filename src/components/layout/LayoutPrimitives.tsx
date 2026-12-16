import type { ReactNode } from "react";
import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { SairaText as Text } from "../SairaText";
import { colors, spacing, typography } from "../../theme";

export interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onActionPress?: () => void;
  right?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function SectionHeader({
  title,
  subtitle,
  actionLabel,
  onActionPress,
  right,
  style,
}: SectionHeaderProps) {
  return (
    <View style={[styles.headerRow, style]}>
      <View style={styles.headerText}>
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {right}
      {!right && actionLabel && onActionPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          hitSlop={8}
          onPress={onActionPress}
          style={({ pressed }) => [
            styles.actionButton,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.actionLabel}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export interface SectionContainerProps {
  title?: string;
  subtitle?: string;
  actionLabel?: string;
  onActionPress?: () => void;
  right?: ReactNode;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** Groups a SectionHeader and its content with standard vertical spacing. */
export function SectionContainer({
  title,
  subtitle,
  actionLabel,
  onActionPress,
  right,
  children,
  style,
}: SectionContainerProps) {
  return (
    <View style={[styles.section, style]}>
      {title ? (
        <SectionHeader
          title={title}
          subtitle={subtitle}
          actionLabel={actionLabel}
          onActionPress={onActionPress}
          right={right}
        />
      ) : null}
      {children}
    </View>
  );
}

export interface SpacerProps {
  size?: keyof typeof spacing;
  horizontal?: boolean;
}

/** Token-driven spacing block to replace hardcoded numeric spacer Views. */
export function Spacer({ size = "md", horizontal = false }: SpacerProps) {
  const value = spacing[size];
  return <View style={horizontal ? { width: value } : { height: value }} />;
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  headerText: {
    flex: 1,
    minWidth: 0,
    gap: spacing.xxs,
  },
  title: {
    color: colors.text,
    ...typography.heading,
  },
  subtitle: {
    color: colors.textSecondary,
    ...typography.caption,
  },
  actionButton: {
    minHeight: 28,
    justifyContent: "center",
    paddingHorizontal: 0,
  },
  actionLabel: {
    color: colors.primary,
    ...typography.caption,
  },
  section: {
    gap: spacing.md,
  },
  pressed: {
    opacity: 0.78,
  },
});
