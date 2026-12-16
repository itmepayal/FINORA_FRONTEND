import { ActivityIndicator, StyleSheet, View } from "react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { AnimatedPressable } from "../../../components/animations/AnimatedPressable";
import { colors, radius, sizes, spacing, typography } from "../../../theme";
import { GoogleLogo } from "./GoogleLogo";

interface GoogleSignInButtonProps {
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
}

export function GoogleSignInButton({
  onPress,
  loading = false,
  disabled = false,
}: GoogleSignInButtonProps) {
  const unavailable = disabled || loading;

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel="Continue with Google"
      accessibilityState={{ disabled: unavailable, busy: loading }}
      disabled={unavailable}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        unavailable && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={colors.text} />
      ) : (
        <View style={styles.iconWrap}>
          <GoogleLogo size={20} />
        </View>
      )}
      <Text style={styles.label}>
        {loading ? "Connecting to Google…" : "Continue with Google"}
      </Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: sizes.button,
    borderRadius: radius.button,
    backgroundColor: colors.cardNeutral,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  iconWrap: {
    width: 22,
    height: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    color: colors.text,
    ...typography.button,
  },
  disabled: {
    opacity: 0.55,
  },
  pressed: {
    opacity: 0.8,
  },
});
