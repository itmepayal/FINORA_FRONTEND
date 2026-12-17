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
import { LoginForm } from "../components/LoginForm";
import { useLoginValidation } from "../hooks/useLoginValidation";
import { signInWithGoogle } from "../services/googleAuth.service";
import { loginWithEmail } from "../../../services/userApi.service";
import { useAuthStore } from "../../../store/auth/auth.store";
import { useTranslation } from "../../../i18n";
import { authStyles as styles } from "../styles/auth.styles";

export function LoginScreen() {
  const { showMessage } = useFeedback();
  const { t } = useTranslation();
  const [enter] = useState(() => new Animated.Value(0));
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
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

  const onAuthenticatedSubmit = useCallback(
    async (normalizedEmail: string, password: string) => {
      useAuthStore.getState().beginAuthentication();
      try {
        await loginWithEmail(normalizedEmail, password);
        await useAuthStore.getState().completeAuthentication();
      } catch (error) {
        useAuthStore.getState().cancelAuthentication();
        showMessage({
          title: t("auth.loginFailed"),
          message:
            error instanceof Error
              ? error.message
              : "Unable to sign in. Please check your credentials and try again.",
          variant: "error",
        });
      }
    },
    [showMessage, t],
  );

  const form = useLoginValidation({ onAuthenticatedSubmit });
  const isLoginLoading = form.submitting;

  const onGoogleSignIn = useCallback(async () => {
    if (googleBusyRef.current) return;
    googleBusyRef.current = true;
    setIsGoogleLoading(true);
    useAuthStore.getState().beginAuthentication();
    try {
      const result = await signInWithGoogle();
      if (result.status === "success") {
        await useAuthStore.getState().completeAuthentication();
      } else {
        useAuthStore.getState().cancelAuthentication();
        if (result.status === "unavailable") {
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
      }
    } catch (error) {
      useAuthStore.getState().cancelAuthentication();
      showMessage({
        title: "Google Sign-In failed",
        message:
          error instanceof Error
            ? error.message
            : "Unable to connect to Google Sign-In. Please try again.",
        variant: "error",
      });
    } finally {
      googleBusyRef.current = false;
      setIsGoogleLoading(false);
    }
  }, [showMessage]);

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
              <Text style={styles.heading}>{t("auth.welcomeBack")}</Text>
              <Text style={styles.subheading}>{t("auth.signInSubtitle")}</Text>
            </View>

            <LoginForm
              email={form.email}
              password={form.password}
              errors={form.errors}
              submitting={isLoginLoading}
              canSubmit={form.canSubmit}
              onChangeEmail={form.onChangeEmail}
              onChangePassword={form.onChangePassword}
              onBlurEmail={form.onBlurEmail}
              onBlurPassword={form.onBlurPassword}
              onSubmit={() => void form.handleSubmit()}
            />

            <AuthDivider />

            <GoogleSignInButton
              loading={isGoogleLoading}
              onPress={() => void onGoogleSignIn()}
            />
          </Animated.View>
        </View>

        <Text style={styles.footer}>
          {t("auth.newToFinora")}{" "}
          <Text
            onPress={() => router.push("/auth/register" as never)}
            style={styles.link}
            accessibilityRole="link"
          >
            {t("auth.createAnAccount")}
          </Text>
        </Text>
      </View>
    </Screen>
  );
}
