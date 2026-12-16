import { View } from "react-native";
import { FormInput, PrimaryButton } from "../../../components/ui/index";
import type { ForgotPasswordErrors } from "../types/recovery.types";
import { authStyles as styles } from "../styles/auth.styles";

interface ForgotPasswordFormProps {
  email: string;
  errors: ForgotPasswordErrors;
  submitting: boolean;
  canSubmit: boolean;
  onChangeEmail: (value: string) => void;
  onBlurEmail: () => void;
  onSubmit: () => void;
}

export function ForgotPasswordForm({
  email,
  errors,
  submitting,
  canSubmit,
  onChangeEmail,
  onBlurEmail,
  onSubmit,
}: ForgotPasswordFormProps) {
  return (
    <>
      <View style={styles.fields}>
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
          returnKeyType="done"
          onSubmitEditing={onSubmit}
        />
      </View>

      <View style={styles.cta}>
        <PrimaryButton
          title="Send Reset Link"
          loading={submitting}
          disabled={!canSubmit}
          onPress={onSubmit}
        />
      </View>
    </>
  );
}
