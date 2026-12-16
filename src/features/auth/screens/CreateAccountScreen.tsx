import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Easing, View } from "react-native";
import { router } from "expo-router";
import { SairaText as Text } from "../../../components/SairaText";
import { FinoraLogo } from "../../../components/FinoraBrand";
import { useFeedback } from "../../../components/FeedbackProvider";
import { Screen } from "../../../components/ui/index";
import { colors } from "../../../theme";
import { AuthDivider } from "../components/AuthDivider";
import { GoogleSignInButton } from "../components/GoogleSignInButton";
import { RegistrationForm } from "../components/RegistrationForm";
import { useRegistrationValidation } from "../hooks/useRegistrationValidation";
import { authStyles as styles } from "../styles/auth.styles";
import { signInWithGoogle } from "../services/googleAuth.service";
import { registerWithEmail } from "../../../services/userApi.service";
import { useTranslation } from "../../../i18n";

export function CreateAccountScreen() {
  const { showMessage } = useFeedback();
  const { t } = useTranslation();
  const [enter] = useState(() => new Animated.Value(0));
  const [googleLoading, setGoogleLoading] = useState(false);
  const googleBusyRef = useRef(false);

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
    async (values: { name: string; email: string; password: string }) => {
      try {
        await registerWithEmail({
          name: values.name,
          email: values.email,
          password: values.password,
        });
        router.replace("/(tabs)" as never);
      } catch (error) {
        showMessage({
          title: t("auth.registerFailed"),
          message:
            error instanceof Error
              ? error.message
              : "Could not create your account. Please try again.",
          variant: "error",
        });
      }
    },
    [showMessage, t],
  );

  const form = useRegistrationValidation({ onValidSubmit });

  const onGoogleSignUp = useCallback(async () => {
    if (googleBusyRef.current || form.submitting) return;
    googleBusyRef.current = true;
    setGoogleLoading(true);
    try {
      const result = await signInWithGoogle();
      if (result.status === "success") {
        router.replace("/(tabs)" as never);
      } else if (result.status === "unavailable") {
        showMessage({
          title: "Google Sign-In unavailable",
          message: result.reason,
          variant: "info",
        });
      } else if (result.status === "error") {
        showMessage({
          title: "Google Sign-In failed",
          message: result.message,
          variant: "error",
        });
      }
    } finally {
      googleBusyRef.current = false;
      setGoogleLoading(false);
    }
  }, [form.submitting, showMessage]);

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
              <Text style={styles.heading}>{t("auth.createAccount")}</Text>
              <Text style={styles.subheading}>
                {t("auth.createAccountSubtitle")}
              </Text>
            </View>

            <RegistrationForm
              name={form.name}
              email={form.email}
              password={form.password}
              confirmPassword={form.confirmPassword}
              errors={form.errors}
              strength={form.strength}
              submitting={form.submitting || googleLoading}
              canSubmit={form.canSubmit && !googleLoading}
              onChangeName={form.onChangeName}
              onChangeEmail={form.onChangeEmail}
              onChangePassword={form.onChangePassword}
              onChangeConfirmPassword={form.onChangeConfirmPassword}
              onBlurName={form.onBlurName}
              onBlurEmail={form.onBlurEmail}
              onBlurPassword={form.onBlurPassword}
              onBlurConfirmPassword={form.onBlurConfirmPassword}
              onSubmit={() => void form.handleSubmit()}
            />
          </Animated.View>
        </View>
        <Text style={styles.footer}>
          {t("auth.alreadyHaveAccount")}{" "}
          <Text
            onPress={() => router.push("/auth/login" as never)}
            style={styles.link}
            accessibilityRole="link"
          >
            {t("auth.signIn")}
          </Text>
        </Text>
      </View>
    </Screen>
  );
}
