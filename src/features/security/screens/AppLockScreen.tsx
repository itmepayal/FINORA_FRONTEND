import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  BackHandler,
  Easing,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, Delete, ShieldCheck } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { FinoraLogo } from "../../../components/FinoraBrand";
import { useFeedback } from "../../../components/FeedbackProvider";
import { Screen } from "../../../components/ui";
import { AnimatedPressable } from "../../../components/animations/AnimatedPressable";
import { authStyles } from "../../auth/styles/auth.styles";
import {
  colors,
  fontFamily,
  radius,
  spacing,
  typography,
} from "../../../theme";
import {
  PIN_DOTS,
  setFinoraUnlocked,
} from "../../../components/shared/UtilityScreenShared";
import {
  disableStoredAppLock,
  saveNewPin,
  verifyStoredPin,
} from "../services/appLock.service";

export type AppLockMode = "unlock" | "setup" | "change" | "disable";

interface AppLockScreenProps {
  onUnlock?: () => void;
  onCancel?: () => void;
  setup?: boolean;
  mode?: AppLockMode;
}

const KEYPAD_ROWS = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
  ["", "0", "del"],
] as const;

export function AppLockScreen({
  onUnlock,
  onCancel,
  setup = false,
  mode,
}: AppLockScreenProps) {
  const effectiveMode: AppLockMode = mode ?? (setup ? "setup" : "unlock");
  const { showMessage } = useFeedback();
  const insets = useSafeAreaInsets();

  const [digits, setDigits] = useState("");
  const [firstPin, setFirstPin] = useState("");
  const [phase, setPhase] = useState<"verifyCurrent" | "enter" | "confirm">(
    effectiveMode === "change" || effectiveMode === "disable"
      ? "verifyCurrent"
      : "enter",
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [enterAnim] = useState(() => new Animated.Value(0));
  const shakeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(enterAnim, {
      toValue: 1,
      duration: 420,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [enterAnim]);

  useEffect(() => {
    if (effectiveMode !== "unlock") return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => true);
    return () => sub.remove();
  }, [effectiveMode]);

  const triggerShake = useCallback(() => {
    shakeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(shakeAnim, {
        toValue: 10,
        duration: 55,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: -10,
        duration: 55,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: 8,
        duration: 55,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: -8,
        duration: 55,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: 0,
        duration: 55,
        useNativeDriver: true,
      }),
    ]).start();
  }, [shakeAnim]);

  const failWithError = useCallback(
    (msg: string) => {
      setError(msg);
      setDigits("");
      triggerShake();
    },
    [triggerShake],
  );

  const submitPin = async (value: string) => {
    if (value.length !== 6 || busy) return;
    setBusy(true);
    setError("");

    try {
      if (effectiveMode === "disable") {
        const res = await disableStoredAppLock(value);
        if (!res.ok) {
          failWithError(res.message);
          return;
        }
        setFinoraUnlocked(true);
        onUnlock?.();
        return;
      }

      if (effectiveMode === "change" && phase === "verifyCurrent") {
        const res = await verifyStoredPin(value);
        if (!res.ok) {
          failWithError(res.message);
          return;
        }
        setDigits("");
        setPhase("enter");
        return;
      }

      if (effectiveMode === "setup" || effectiveMode === "change") {
        if (phase === "enter") {
          setFirstPin(value);
          setDigits("");
          setPhase("confirm");
          return;
        }
        if (value !== firstPin) {
          setFirstPin("");
          setPhase("enter");
          failWithError("PINs did not match. Enter a new 6-digit PIN.");
          return;
        }
        await saveNewPin(value);
        setFinoraUnlocked(true);
        onUnlock?.();
        return;
      }

      const res = await verifyStoredPin(value);
      if (!res.ok) {
        failWithError(res.message);
        return;
      }
      setFinoraUnlocked(true);
      onUnlock?.();
    } catch (e) {
      failWithError(e instanceof Error ? e.message : "Could not process PIN.");
    } finally {
      setBusy(false);
    }
  };

  const handleKeyPress = (key: string) => {
    if (busy) return;
    if (key === "del") {
      setDigits((prev) => prev.slice(0, -1));
      if (error) setError("");
      return;
    }
    if (digits.length >= 6) return;
    const next = digits + key;
    setDigits(next);
    if (error) setError("");
    if (next.length === 6) {
      void submitPin(next);
    }
  };

  const heading =
    effectiveMode === "setup"
      ? phase === "confirm"
        ? "Confirm your PIN"
        : "Set up App Lock"
      : effectiveMode === "change"
        ? phase === "verifyCurrent"
          ? "Verify current PIN"
          : phase === "confirm"
            ? "Confirm new PIN"
            : "Create new PIN"
        : effectiveMode === "disable"
          ? "Disable App Lock"
          : "Welcome back";

  const subheading =
    effectiveMode === "setup"
      ? phase === "confirm"
        ? "Re-enter your 6-digit PIN to save it"
        : "Choose a 6-digit PIN to protect Finora"
      : effectiveMode === "change"
        ? phase === "verifyCurrent"
          ? "Enter your current 6-digit PIN"
          : phase === "confirm"
            ? "Re-enter your new 6-digit PIN"
            : "Enter your new 6-digit PIN"
        : effectiveMode === "disable"
          ? "Enter your current PIN to turn off App Lock"
          : "Enter your 6-digit PIN to unlock";

  const enterStyle = {
    opacity: enterAnim,
    transform: [
      {
        translateY: enterAnim.interpolate({
          inputRange: [0, 1],
          outputRange: [12, 0],
        }),
      },
    ],
  };

  return (
    <Screen scroll={false}>
      <View
        style={[
          lockStyles.container,
          { paddingBottom: Math.max(insets.bottom, spacing.lg) },
        ]}
      >
        <View>
          <View style={authStyles.topBar}>
            {onCancel ? (
              <Pressable
                onPress={onCancel}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Go back"
                style={({ pressed }) => [
                  authStyles.backButton,
                  pressed && authStyles.pressed,
                ]}
              >
                <ArrowLeft size={22} color={colors.text} />
              </Pressable>
            ) : (
              <View style={lockStyles.lockPill}>
                <ShieldCheck size={14} color={colors.primary} />
                <Text style={lockStyles.lockPillText}>Protected</Text>
              </View>
            )}
          </View>

          <View style={authStyles.brandRow}>
            <FinoraLogo markSize={28} wordmark={false} delay={60} />
            <Text style={authStyles.brandWordmark}>finora</Text>
          </View>

          <Animated.View style={[authStyles.headingBlock, enterStyle]}>
            <Text style={authStyles.heading}>{heading}</Text>
            <Text style={authStyles.subheading}>{subheading}</Text>
          </Animated.View>

          <Animated.View
            style={[
              lockStyles.dotsCard,
              { transform: [{ translateX: shakeAnim }] },
            ]}
          >
            <View style={lockStyles.dotsRow}>
              {PIN_DOTS.map((_, i) => {
                const filled = i < digits.length;
                return (
                  <View
                    key={i}
                    style={[
                      lockStyles.dot,
                      filled && lockStyles.dotFilled,
                      Boolean(error) && lockStyles.dotError,
                    ]}
                  />
                );
              })}
            </View>
            {error ? (
              <Text accessibilityRole="alert" style={lockStyles.errorText}>
                {error}
              </Text>
            ) : null}
          </Animated.View>
        </View>

        <View style={lockStyles.padSection}>
          {busy ? (
            <ActivityIndicator
              color={colors.primary}
              style={{ marginBottom: spacing.xs }}
            />
          ) : null}

          <View style={lockStyles.keypad}>
            {KEYPAD_ROWS.map((row, rIdx) => (
              <View key={`row-${rIdx}`} style={lockStyles.keyRow}>
                {row.map((key, cIdx) => {
                  if (!key) {
                    return (
                      <View
                        key={`empty-${cIdx}`}
                        style={lockStyles.keyPlaceholder}
                      />
                    );
                  }

                  return (
                    <AnimatedPressable
                      key={key}
                      disabled={busy}
                      accessibilityRole="button"
                      accessibilityLabel={
                        key === "del" ? "Delete digit" : `Digit ${key}`
                      }
                      onPress={() => handleKeyPress(key)}
                      style={lockStyles.key}
                    >
                      {key === "del" ? (
                        <Delete size={21} color={colors.textSecondary} />
                      ) : (
                        <Text style={lockStyles.keyText}>{key}</Text>
                      )}
                    </AnimatedPressable>
                  );
                })}
              </View>
            ))}
          </View>

          {effectiveMode === "unlock" ? (
            <Pressable
              onPress={() =>
                showMessage({
                  title: "Forgot your PIN?",
                  message:
                    "App Lock PINs are stored only on this device for your security. To reset App Lock, reinstall Finora or clear app data after backing up your account.",
                  variant: "info",
                })
              }
              style={lockStyles.forgotBtn}
            >
              <Text style={authStyles.link}>Forgot PIN?</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </Screen>
  );
}

const lockStyles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "space-between",
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.md,
  },
  lockPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  lockPillText: {
    color: colors.primary,
    ...typography.caption,
  },
  dotsCard: {
    alignItems: "center",
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    borderRadius: radius.card,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: spacing.sm,
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: colors.borderMuted,
    backgroundColor: colors.background,
  },
  dotFilled: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  dotError: {
    borderColor: colors.expense,
  },
  errorText: {
    color: colors.expense,
    textAlign: "center",
    ...typography.caption,
  },
  padSection: {
    width: "100%",
    alignItems: "center",
    gap: spacing.sm,
  },
  keypad: {
    width: "100%",
    gap: spacing.sm,
  },
  keyRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  key: {
    flex: 1,
    height: 56,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  keyPlaceholder: {
    flex: 1,
    height: 56,
  },
  keyText: {
    color: colors.text,
    fontFamily: fontFamily.semiBold,
    fontSize: 22,
  },
  forgotBtn: {
    paddingVertical: spacing.xs,
  },
});
