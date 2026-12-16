import { View } from "react-native";
import { PasswordInput, PrimaryButton } from "../../../components/ui/index";
import type {
  CreatePasswordErrors,
  PasswordStrengthResult,
} from "../types/password.types";
import { authStyles as styles } from "../styles/auth.styles";
import { PasswordRequirements } from "./PasswordRequirements";
import { PasswordStrengthIndicator } from "./PasswordStrengthIndicator";

interface CreatePasswordFormProps {
  password: string;
  confirmPassword: string;
  errors: CreatePasswordErrors;
  strength: PasswordStrengthResult;
  submitting: boolean;
  canSubmit: boolean;
  onChangePassword: (value: string) => void;
  onChangeConfirmPassword: (value: string) => void;
  onBlurPassword: () => void;
  onBlurConfirmPassword: () => void;
  onSubmit: () => void;
}

export function CreatePasswordForm({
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
}: CreatePasswordFormProps) {
  return (
    <>
      <View style={styles.fields}>
        <PasswordInput
          label="Create Password"
          value={password}
          onChangeText={onChangePassword}
          onBlur={onBlurPassword}
          error={errors.password}
          description="Use at least 8 characters."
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
          title="Create Password"
          loading={submitting}
          disabled={!canSubmit}
          onPress={onSubmit}
        />
      </View>
    </>
  );
}
