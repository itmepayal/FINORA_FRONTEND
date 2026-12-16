import { View } from "react-native";
import { router } from "expo-router";
import {
  FormInput,
  GhostButton,
  PasswordInput,
  PrimaryButton,
} from "../../../components/ui/index";
import type { LoginFieldErrors } from "../types/login.types";
import { authStyles as styles } from "../styles/auth.styles";

interface LoginFormProps {
  email: string;
  password: string;
  errors: LoginFieldErrors;
  submitting: boolean;
  canSubmit: boolean;
  onChangeEmail: (value: string) => void;
  onChangePassword: (value: string) => void;
  onBlurEmail: () => void;
  onBlurPassword: () => void;
  onSubmit: () => void;
}

export function LoginForm({
  email,
  password,
  errors,
  submitting,
  canSubmit,
  onChangeEmail,
  onChangePassword,
  onBlurEmail,
  onBlurPassword,
  onSubmit,
}: LoginFormProps) {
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
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          placeholder="you@example.com"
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
          placeholder="Your password"
          textContentType="password"
          autoComplete="password"
          returnKeyType="done"
          onSubmitEditing={onSubmit}
        />
      </View>

      <View style={styles.forgot}>
        <GhostButton
          title="Forgot password?"
          align="right"
          disabled={submitting}
          onPress={() => router.push("/auth/forgot-password" as never)}
        />
      </View>

      <View style={styles.cta}>
        <PrimaryButton
          title="Sign In"
          loading={submitting}
          disabled={!canSubmit}
          onPress={onSubmit}
        />
      </View>
    </>
  );
}
