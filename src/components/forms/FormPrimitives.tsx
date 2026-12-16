import { useState } from "react";
import { Pressable, StyleSheet, View, type TextInputProps } from "react-native";
import { AlertCircle, Eye, EyeOff } from "lucide-react-native";
import { SairaText as Text, SairaTextInput as TextInput } from "../SairaText";
import { colors, radius, sizes, spacing, typography } from "../../theme";
export { SelectionField, type SelectionFieldProps } from "./SelectionField";

/** Standard form validation error message with alert semantics. */
export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <View style={styles.errorRow}>
      <AlertCircle size={14} color={colors.expense} />
      <Text accessibilityRole="alert" style={styles.errorText}>
        {message}
      </Text>
    </View>
  );
}

/** Standard form helper caption. */
export function FormHelperText({ text }: { text?: string }) {
  if (!text) return null;
  return <Text style={styles.helperText}>{text}</Text>;
}

export interface PasswordInputProps extends Omit<TextInputProps, "secureTextEntry"> {
  label?: string;
  description?: string;
  error?: string;
  required?: boolean;
}

/** Password input with consistent Finora focus treatment and accessible visibility toggle. */
export function PasswordInput({
  label,
  description,
  error,
  required,
  style,
  accessibilityLabel,
  onFocus,
  onBlur,
  ...props
}: PasswordInputProps) {
  const [hidden, setHidden] = useState(true);
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.field}>
      {label ? (
        <Text style={styles.label}>
          {label}
          {required ? <Text style={styles.required}> *</Text> : null}
        </Text>
      ) : null}
      <View
        style={[
          styles.passwordWrap,
          focused && !error ? styles.inputFocused : null,
          error ? styles.inputError : null,
          props.editable === false ? styles.inputDisabled : null,
        ]}
      >
        <TextInput
          {...props}
          secureTextEntry={hidden}
          accessibilityLabel={accessibilityLabel ?? label}
          accessibilityHint={error ?? description}
          accessibilityState={{ disabled: props.editable === false }}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          placeholderTextColor={props.placeholderTextColor ?? colors.textMuted}
          selectionColor={props.selectionColor ?? colors.primary}
          style={[styles.passwordInput, style]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={hidden ? "Show password" : "Hide password"}
          hitSlop={8}
          onPress={() => setHidden((prev) => !prev)}
          style={({ pressed }) => [styles.toggleButton, pressed && styles.pressed]}
        >
          {hidden ? (
            <Eye size={18} color={colors.textMuted} />
          ) : (
            <EyeOff size={18} color={colors.primary} />
          )}
        </Pressable>
      </View>
      {error ? <FormError message={error} /> : <FormHelperText text={description} />}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  label: { color: colors.textSecondary, ...typography.bodyMedium },
  required: { color: colors.expense },
  passwordWrap: {
    minHeight: sizes.input,
    borderRadius: radius.input,
    backgroundColor: colors.input,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: spacing.md,
    paddingRight: spacing.xs,
  },
  passwordInput: {
    flex: 1,
    minHeight: sizes.input - 2,
    color: colors.text,
    ...typography.input,
    paddingVertical: 0,
    includeFontPadding: false,
  },
  toggleButton: {
    minWidth: sizes.touchTarget,
    minHeight: sizes.input - 2,
    alignItems: "center",
    justifyContent: "center",
  },
  inputFocused: { borderColor: colors.borderActive },
  inputError: { borderColor: colors.expense },
  inputDisabled: { opacity: 0.55 },
  errorRow: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  errorText: { flex: 1, color: colors.expense, ...typography.caption },
  helperText: { color: colors.textMuted, ...typography.caption },
  pressed: { opacity: 0.78 },
});
