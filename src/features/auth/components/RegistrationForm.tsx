import { StyleSheet, View } from "react-native";
import { SairaText as Text } from "../../../components/SairaText";
import {
  FormInput,
  PasswordInput,
  PrimaryButton,
} from "../../../components/ui/index";
import { colors, spacing, typography } from "../../../theme";
import type { PasswordStrengthResult } from "../types/password.types";
import type { RegistrationErrors } from "../types/registration.types";
import { authStyles as styles } from "../styles/auth.styles";
import { PasswordStrengthIndicator } from "./PasswordStrengthIndicator";

interface RegistrationFormProps {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  errors: RegistrationErrors;
  strength: PasswordStrengthResult;
  submitting: boolean;
  canSubmit: boolean;
  onChangeName: (v: string) => void;
  onChangeEmail: (v: string) => void;
  onChangePassword: (v: string) => void;
  onChangeConfirmPassword: (v: string) => void;
  onBlurName: () => void;
  onBlurEmail: () => void;
  onBlurPassword: () => void;
  onBlurConfirmPassword: () => void;
  onSubmit: () => void;
}

export function RegistrationForm({
  name,
  email,
  password,
  confirmPassword,
  errors,
  strength,
  submitting,
  canSubmit,
  onChangeName,
  onChangeEmail,
  onChangePassword,
  onChangeConfirmPassword,
  onBlurName,
  onBlurEmail,
  onBlurPassword,
  onBlurConfirmPassword,
  onSubmit,
}: RegistrationFormProps) {
  return (
    <>
      <View style={styles.fields}>
        <FormInput
          label="Full name"
          value={name}
          onChangeText={onChangeName}
          onBlur={onBlurName}
          error={errors.name}
          editable={!submitting}
          placeholder="Your full name"
          autoCapitalize="words"
          textContentType="name"
          autoComplete="name"
          returnKeyType="next"
        />
        <FormInput
          label="Email address"
          value={email}
          onChangeText={onChangeEmail}
          onBlur={onBlurEmail}
          error={errors.email}
          editable={!submitting}
          placeholder="you@example.com"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="emailAddress"
          autoComplete="email"
          returnKeyType="next"
        />
        <PasswordInput
          label="Password"
          value={password}
          onChangeText={onChangePassword}
          onBlur={onBlurPassword}
          error={errors.password}
          editable={!submitting}
          placeholder="At least 8 characters"
          textContentType="newPassword"
          autoComplete="new-password"
          returnKeyType="next"
        />
        <PasswordStrengthIndicator strength={strength} />
        <PasswordInput
          label="Confirm Password"
          value={confirmPassword}
          onChangeText={onChangeConfirmPassword}
          onBlur={onBlurConfirmPassword}
          error={errors.confirmPassword}
          editable={!submitting}
          placeholder="Re-enter your password"
          textContentType="newPassword"
          autoComplete="new-password"
          returnKeyType="done"
          onSubmitEditing={onSubmit}
        />
      </View>

      <Text style={localStyles.terms}>
        By continuing, you agree to Finora’s terms and privacy policy.
      </Text>

      <View style={styles.cta}>
        <PrimaryButton
          title="Create Account"
          loading={submitting}
          disabled={!canSubmit}
          onPress={onSubmit}
        />
      </View>
    </>
  );
}

const localStyles = StyleSheet.create({
  terms: {
    color: colors.textMuted,
    ...typography.caption,
    marginTop: spacing.md,
  },
});
