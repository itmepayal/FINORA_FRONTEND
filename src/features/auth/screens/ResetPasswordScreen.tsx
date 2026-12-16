import { useCallback, useEffect, useState } from "react";
import { Animated, Easing, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { SairaText as Text } from "../../../components/SairaText";
import { FinoraLogo } from "../../../components/FinoraBrand";
import { useFeedback } from "../../../components/FeedbackProvider";
import {
  InlineAlert,
  PrimaryButton,
  Screen,
  Spacer,
} from "../../../components/ui/index";
import { colors } from "../../../theme";
import { AuthSuccessState } from "../components/AuthSuccessState";
import { ResetPasswordForm } from "../components/ResetPasswordForm";
import { useResetPasswordValidation } from "../hooks/useResetPasswordValidation";
import { confirmPasswordReset } from "../services/passwordRecovery.service";
import { authStyles as styles } from "../styles/auth.styles";

export function ResetPasswordScreen() {
  const { showMessage } = useFeedback();
  const params = useLocalSearchParams<{ token?: string | string[] }>();
  const token = Array.isArray(params.token) ? params.token[0] : params.token;
  const [enter] = useState(() => new Animated.Value(0));
  const [resetDone, setResetDone] = useState<string | null>(null);
  const [expiredMessage, setExpiredMessage] = useState<string | null>(null);

  useEffect(() => {
    Animated.timing(enter, {
      toValue: 1,
      duration: 450,
      delay: 300,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [enter]);

  const enterStyle = {
    opacity: enter,
    transform: [
      {
        translateY: enter.interpolate({
          inputRange: [0, 1],
          outputRange: [12, 0],
        }),
      },
    ],
  };

  const onValidSubmit = useCallback(
    async (resetToken: string, newPassword: string) => {
      const result = await confirmPasswordReset(resetToken, newPassword);
      if (result.status === "success") {
        setResetDone(result.message);
        return true;
      }
      if (result.status === "expired_token") {
        setExpiredMessage(result.message);
        return false;
      }
      showMessage({
        title:
          result.status === "unavailable"
            ? "Password reset unavailable"
            : "Reset failed",
        message: result.message,
        variant: result.status === "unavailable" ? "info" : "error",
      });
      return false;
    },
    [showMessage],
  );

  const form = useResetPasswordValidation({ token, onValidSubmit });
  const invalidTokenMessage = expiredMessage ?? form.tokenError;

  return (
    <Screen>
      <View style={styles.content}>
        <View>
          <View style={styles.brandRow}>
            <FinoraLogo markSize={28} wordmark={false} delay={100} />
            <Text style={styles.brandWordmark}>finora</Text>
          </View>

          <Animated.View style={enterStyle}>
            <View style={styles.headingBlock}>
              <Text style={styles.heading}>Create new password</Text>
              <Text style={styles.subheading}>
                Enter and confirm your new account password.
              </Text>
            </View>

            {resetDone ? (
              <AuthSuccessState
                title="Password updated"
                message={resetDone}
                actionLabel="Back to Sign In"
                onAction={() => router.replace("/auth/login" as never)}
              />
            ) : invalidTokenMessage ? (
              <View>
                <InlineAlert
                  title="Reset link unavailable"
                  message={invalidTokenMessage}
                  variant="warning"
                />
                <Spacer size="lg" />
                <PrimaryButton
                  title="Request new reset link"
                  onPress={() =>
                    router.replace("/auth/forgot-password" as never)
                  }
                />
              </View>
            ) : (
              <ResetPasswordForm
                password={form.password}
                confirmPassword={form.confirmPassword}
                errors={form.errors}
                strength={form.strength}
                submitting={form.submitting}
                canSubmit={form.canSubmit}
                onChangePassword={form.onChangePassword}
                onChangeConfirmPassword={form.onChangeConfirmPassword}
                onBlurPassword={form.onBlurPassword}
                onBlurConfirmPassword={form.onBlurConfirmPassword}
                onSubmit={() => void form.handleSubmit()}
              />
            )}
          </Animated.View>
        </View>

        <Text style={styles.footer}>
          Remember your password?{" "}
          <Text
            onPress={() => router.replace("/auth/login" as never)}
            style={styles.link}
            accessibilityRole="link"
          >
            Back to Sign In
          </Text>
        </Text>
      </View>
    </Screen>
  );
}
