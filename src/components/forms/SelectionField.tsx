import type { ComponentProps } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { ChevronDown } from "lucide-react-native";
import { SairaText as Text } from "../SairaText";
import { colors, radius, sizes, spacing, typography } from "../../theme";

export interface SelectionFieldProps {
  label?: string;
  value: string;
  placeholder?: string;
  onPress: () => void;
  disabled?: boolean;
  error?: string;
  leftIcon?: ComponentProps<typeof View>["children"];
}

/** Pressable selector field matching FormInput height, radius, and border tokens. */
export function SelectionField({
  label,
  value,
  placeholder = "Select option",
  onPress,
  disabled = false,
  error,
  leftIcon,
}: SelectionFieldProps) {
  return (
    <View style={styles.field}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          label ? `${label}: ${value || placeholder}` : value || placeholder
        }
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.selectButton,
          error ? styles.inputError : null,
          disabled ? styles.inputDisabled : null,
          pressed && styles.pressed,
        ]}
      >
        {leftIcon}
        <Text
          numberOfLines={1}
          style={[styles.selectText, !value && styles.placeholderText]}
        >
          {value || placeholder}
        </Text>
        <ChevronDown size={18} color={colors.textMuted} />
      </Pressable>
      {error ? (
        <Text accessibilityRole="alert" style={styles.errorText}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  label: { color: colors.textSecondary, ...typography.bodyMedium },
  selectButton: {
    minHeight: sizes.input,
    borderRadius: radius.input,
    backgroundColor: colors.input,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  selectText: { flex: 1, color: colors.text, ...typography.input },
  placeholderText: { color: colors.textMuted },
  inputError: { borderColor: colors.expense },
  inputDisabled: { opacity: 0.55 },
  errorText: { color: colors.expense, ...typography.caption },
  pressed: { opacity: 0.78 },
});
