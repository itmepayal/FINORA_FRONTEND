import { useCallback, useEffect, useState } from "react";
import { Animated, Easing, View } from "react-native";
import { router } from "expo-router";
import { SairaText as Text } from "../../../components/SairaText";
import { FinoraLogo } from "../../../components/FinoraBrand";
import { useFeedback } from "../../../components/FeedbackProvider";
import { Screen } from "../../../components/ui/index";
import { colors } from "../../../theme";
import { AuthSuccessState } from "../components/AuthSuccessState";
import { ForgotPasswordForm } from "../components/ForgotPasswordForm";
import { useForgotPasswordValidation } from "../hooks/useForgotPasswordValidation";
import { requestPasswordReset } from "../services/passwordRecovery.service";
import { authStyles as styles } from "../styles/auth.styles";

export function ForgotPasswordScreen() {
  const { showMessage } = useFeedback();
  const [enter] = useState(() => new Animated.Value(0));
  const [sentMessage, setSentMessage] = useState<string | null>(null);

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
    async (normalizedEmail: string) => {
      const result = await requestPasswordReset(normalizedEmail);
      if (result.status === "success") {
        setSentMessage(result.message);
        return;
      }
      showMessage({
        title:
          result.status === "unavailable"
            ? "Password reset unavailable"
            : "Request failed",
        message: result.message,
        variant: result.status === "unavailable" ? "info" : "error",
      });
    },
    [showMessage],
  );

  const form = useForgotPasswordValidation({ onValidSubmit });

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
              <Text style={styles.heading}>Forgot password?</Text>
              <Text style={styles.subheading}>
                No worries! Enter your email address to recover your account.
              </Text>
            </View>

            {sentMessage ? (
              <AuthSuccessState
                title="Check your email"
                message={sentMessage}
                actionLabel="Back to Sign In"
                onAction={() => router.replace("/auth/login" as never)}
              />
            ) : (
              <ForgotPasswordForm
                email={form.email}
                errors={form.errors}
                submitting={form.submitting}
                canSubmit={form.canSubmit}
                onChangeEmail={form.onChangeEmail}
                onBlurEmail={form.onBlurEmail}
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
