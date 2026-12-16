import { useState } from "react";
import { StyleSheet, View, type TextInputProps } from "react-native";
import { Search, AlertCircle } from "lucide-react-native";

import { SairaText as Text, SairaTextInput as TextInput } from "../SairaText";
import { colors, radius, sizes, spacing, typography } from "../../theme";

export function Label({ children }: { children: string }) {
  return <Text style={s.label}>{children}</Text>;
}

export function FormInput({
  label,
  description,
  error,
  required,
  style,
  accessibilityLabel,
  onFocus,
  onBlur,
  ...props
}: TextInputProps & {
  label?: string;
  description?: string;
  error?: string;
  required?: boolean;
}) {
  const inputId = props.nativeID;
  const [focused, setFocused] = useState(false);

  return (
    <View style={s.field}>
      {label ? (
        <Text
          nativeID={inputId ? `${inputId}-label` : undefined}
          style={s.label}
        >
          {label}
          {required ? <Text style={s.required}> *</Text> : null}
        </Text>
      ) : null}
      <TextInput
        {...props}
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
        style={[
          s.formInput,
          focused && !error ? s.inputFocused : null,
          error ? s.inputError : null,
          props.editable === false ? s.inputDisabled : null,
          style,
        ]}
      />
      {error ? (
        <View style={s.errorRow}>
          <AlertCircle size={14} color={colors.expense} />
          <Text accessibilityRole="alert" style={s.fieldError}>
            {error}
          </Text>
        </View>
      ) : description ? (
        <Text style={s.fieldDescription}>{description}</Text>
      ) : null}
    </View>
  );
}

export const Input = FormInput;

export function SearchField({
  value,
  onChangeText,
  placeholder = "Search",
}: {
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <View style={s.search}>
      <Search size={18} color={colors.textMuted} />
      <TextInput
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        selectionColor={colors.primary}
        returnKeyType="search"
        value={value}
        onChangeText={onChangeText}
        style={s.searchInput}
      />
    </View>
  );
}

const s = StyleSheet.create({
  field: { gap: spacing.xs },
  label: { color: colors.textSecondary, ...typography.bodyMedium },
  required: { color: colors.expense },
  formInput: {
    minHeight: sizes.input,
    borderRadius: radius.input,
    backgroundColor: colors.input,
    paddingHorizontal: spacing.md,
    color: colors.text,
    ...typography.input,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  inputError: { borderColor: colors.expense },
  inputFocused: { borderColor: colors.borderActive },
  inputDisabled: { opacity: 0.55 },
  errorRow: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  fieldError: { flex: 1, color: colors.expense, ...typography.caption },
  fieldDescription: { color: colors.textMuted, ...typography.caption },
  search: {
    minHeight: sizes.touchTarget,
    borderRadius: radius.md,
    backgroundColor: colors.input,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  searchInput: { color: colors.text, flex: 1, ...typography.input },
});
