import { SairaText as Text } from "./SairaText";
import { useEffect, useState } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { FinoraLogo } from "./FinoraBrand";
import { fontFamily, colors, spacing } from "../theme";
import { getOnboardingComplete } from "../utils/onboarding";
import { getAuthSession } from "../features/auth/services/authSession.service";
import { resolveInitialRoute } from "../utils/navigationGuard";
import { DevGalleryBack } from "./navigation/DevGalleryBack";
import { useReducedMotion } from "../hooks/useReducedMotion";

export function FinoraSplashScreen() {
  const { gallery } = useLocalSearchParams<{ gallery?: string }>();
  const galleryPreview = __DEV__ && gallery === "1";
  const reducedMotion = useReducedMotion();
  const [opacity] = useState(() => new Animated.Value(0));
  const [scale] = useState(() => new Animated.Value(0.92));
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (galleryPreview) return;
    let mounted = true;
    if (reducedMotion) {
      opacity.setValue(1);
      scale.setValue(1);
      progress.setValue(1);
      void Promise.all([
        getOnboardingComplete().catch(() => false),
        getAuthSession().catch(() => ({
          status: "unauthenticated" as const,
          reason: "invalid" as const,
        })),
      ])
        .then(([onboardingComplete, session]) => {
          if (mounted) {
            router.replace(resolveInitialRoute({ onboardingComplete, session }));
          }
        })
        .catch(() => {
          if (mounted) router.replace("/onboarding/welcome");
        });
      return () => {
        mounted = false;
      };
    }
    const entrance = Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 700,
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        speed: 12,
        bounciness: 4,
        useNativeDriver: true,
      }),
      Animated.timing(progress, {
        toValue: 1,
        duration: 1800,
        useNativeDriver: false,
      }),
    ]);
    entrance.start();

    void Promise.all([
      getOnboardingComplete().catch(() => false),
      getAuthSession().catch(() => ({
        status: "unauthenticated" as const,
        reason: "invalid" as const,
      })),
      new Promise<void>((resolve) => setTimeout(resolve, 1850)),
    ])
      .then(([onboardingComplete, session]) => {
        if (mounted) {
          router.replace(resolveInitialRoute({ onboardingComplete, session }));
        }
      })
      .catch(() => {
        if (mounted) router.replace("/onboarding/welcome");
      });

    return () => {
      mounted = false;
      entrance.stop();
    };
  }, [galleryPreview, opacity, progress, reducedMotion, scale]);

  const width = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"],
  });

  return (
    <SafeAreaView style={styles.safe}>
      <DevGalleryBack />
      <View style={styles.center}>
        <Animated.View style={{ opacity, transform: [{ scale }] }}>
          <FinoraLogo markSize={64} />
        </Animated.View>
        <Text style={styles.tagline}>
          Track money. Build wealth. Live smarter.
        </Text>
      </View>
      <View style={styles.progressTrack} accessibilityLabel="Loading Finora">
        <Animated.View style={[styles.progressFill, { width }]} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.onboarding.background,
    paddingHorizontal: spacing.xl,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.lg,
  },
  tagline: {
    color: colors.onboarding.muted,
    fontFamily: fontFamily.regular,
    fontSize: 14,
    letterSpacing: 0.15,
    textAlign: "center",
  },
  progressTrack: {
    width: 144,
    height: 4,
    backgroundColor: colors.onboarding.surface,
    borderRadius: 99,
    alignSelf: "center",
    marginBottom: spacing.xl,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: colors.onboarding.primary,
    borderRadius: 99,
  },
});
