import { useCallback, useEffect, useState } from "react";
import { Animated, Easing, View } from "react-native";
import { router } from "expo-router";
import { SairaText as Text } from "../../../components/SairaText";
import { FinoraLogo } from "../../../components/FinoraBrand";
import { useFeedback } from "../../../components/FeedbackProvider";
import { Screen } from "../../../components/ui/index";
import { colors } from "../../../theme";
import { CreatePasswordForm } from "../components/CreatePasswordForm";
import { useCreatePasswordValidation } from "../hooks/useCreatePasswordValidation";
import { authStyles as styles } from "../styles/auth.styles";

export function CreatePasswordScreen() {
  const { showMessage, toast } = useFeedback();
  const [enter] = useState(() => new Animated.Value(0));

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

  const onValidSubmit = useCallback(() => {
    if (!__DEV__) {
      showMessage({
        title: "Password setup unavailable",
        message:
          "Authentication is not connected in this build. No password was saved.",
        variant: "info",
      });
      return;
    }
    toast.success("Development demo: password requirements verified.");
    router.replace("/auth/login" as never);
  }, [showMessage, toast]);

  const form = useCreatePasswordValidation({ onValidSubmit });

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
              <Text style={styles.heading}>Create password</Text>
              <Text style={styles.subheading}>
                Choose a strong password to protect your account
              </Text>
            </View>

            <CreatePasswordForm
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
          </Animated.View>
        </View>

        <Text style={styles.footer}>
          Already have an account?{" "}
          <Text
            onPress={() => router.push("/auth/login" as never)}
            style={styles.link}
            accessibilityRole="link"
          >
            Sign in
          </Text>
        </Text>
      </View>
    </Screen>
  );
}
