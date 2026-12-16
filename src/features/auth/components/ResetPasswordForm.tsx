import { View } from "react-native";
import { PasswordInput, PrimaryButton } from "../../../components/ui/index";
import type { PasswordStrengthResult } from "../types/password.types";
import type { ResetPasswordErrors } from "../types/recovery.types";
import { authStyles as styles } from "../styles/auth.styles";
import { PasswordRequirements } from "./PasswordRequirements";
import { PasswordStrengthIndicator } from "./PasswordStrengthIndicator";

interface ResetPasswordFormProps {
  password: string;
  confirmPassword: string;
  errors: ResetPasswordErrors;
  strength: PasswordStrengthResult;
  submitting: boolean;
  canSubmit: boolean;
  onChangePassword: (value: string) => void;
  onChangeConfirmPassword: (value: string) => void;
  onBlurPassword: () => void;
  onBlurConfirmPassword: () => void;
  onSubmit: () => void;
}

export function ResetPasswordForm({
  password,
  confirmPassword,
  errors,
  strength,
  submitting,
  canSubmit,
  onChangePassword,
  onChangeConfirmPassword,
  onBlurPassword,
  onBlurConfirmPassword,
  onSubmit,
}: ResetPasswordFormProps) {
  return (
    <>
      <View style={styles.fields}>
        <PasswordInput
          label="New Password"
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
        <PasswordRequirements checks={strength.checks} />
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

      <View style={styles.cta}>
        <PrimaryButton
          title="Reset Password"
          loading={submitting}
          disabled={!canSubmit}
          onPress={onSubmit}
        />
      </View>
    </>
  );
}
