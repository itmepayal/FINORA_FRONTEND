import { useEffect, useState } from "react";
import { Animated, Easing, View } from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import Svg, {
  Defs,
  LinearGradient as SvgGradient,
  Path,
  Stop,
} from "react-native-svg";
import {
  PrimaryButton,
  SecondaryButton,
} from "../../../components/buttons/ButtonVariants";
import { FinoraLogo } from "../../../components/FinoraBrand";
import { Screen } from "../../../components/layout/ScreenPrimitives";
import { SairaText } from "../../../components/SairaText";
import { useReducedMotion } from "../../../hooks/useReducedMotion";
import { colors, gradientDirections, gradients } from "../../../theme";
import { welcomeStyles as styles } from "../styles/onboarding.styles";

const SPARK = [30, 26, 33, 22, 27, 16, 20, 8];
const W = 140;
const H = 40;

function Sparkline() {
  const step = W / (SPARK.length - 1);
  const line = SPARK.map(
    (y, i) => `${i === 0 ? "M" : "L"}${i * step} ${y}`,
  ).join(" ");
  const area = `${line} L${W} ${H} L0 ${H} Z`;
  return (
    <Svg
      width="100%"
      height={48}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
    >
      <Defs>
        <SvgGradient id="spark" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={colors.primary} stopOpacity={0.35} />
          <Stop offset="1" stopColor={colors.primary} stopOpacity={0} />
        </SvgGradient>
      </Defs>
      <Path d={area} fill="url(#spark)" />
      <Path
        d={line}
        fill="none"
        stroke={colors.primary}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function WelcomeScreen() {
  const reduced = useReducedMotion();
  const [values] = useState(() => [0, 1, 2].map(() => new Animated.Value(0)));

  useEffect(() => {
    if (reduced) {
      values.forEach((v) => v.setValue(1));
      return;
    }
    const anim = Animated.stagger(
      100,
      values.map((v) =>
        Animated.timing(v, {
          toValue: 1,
          duration: 450,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ),
    );
    anim.start();
    return () => anim.stop();
  }, [reduced, values]);

  const reveal = (i: number) => ({
    opacity: values[i],
    transform: [
      {
        translateY: values[i].interpolate({
          inputRange: [0, 1],
          outputRange: [12, 0],
        }),
      },
    ],
  });

  return (
    <Screen>
      <View style={styles.content}>
        <View style={styles.topSection}>
          {/* Brand row matching LoginScreen */}
          <View style={styles.brandRow}>
            <FinoraLogo markSize={28} wordmark={false} delay={100} />
            <SairaText style={styles.brandWordmark}>finora</SairaText>
          </View>

          {/* Headline & description */}
          <Animated.View style={[styles.copy, reveal(0)]}>
            <SairaText style={styles.heading}>
              {"Your money,\nin better balance."}
            </SairaText>
            <SairaText style={styles.subtitle}>
              Track every expense, plan calm monthly budgets, and see your goals
              clearly in one place.
            </SairaText>
          </Animated.View>

          {/* Fintech balance preview card */}
          <Animated.View
            style={reveal(1)}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <LinearGradient
              colors={gradients.card}
              start={gradientDirections.card.start}
              end={gradientDirections.card.end}
              style={styles.previewCard}
            >
              <View style={styles.previewRow}>
                <SairaText style={styles.previewLabel}>Total balance</SairaText>
                <View style={styles.deltaChip}>
                  <SairaText style={styles.deltaText}>+4.2%</SairaText>
                </View>
              </View>
              <SairaText style={styles.previewAmount}>₹1,24,580</SairaText>
              <Sparkline />
              <View style={styles.chipsRow}>
                <View style={styles.chip}>
                  <View style={styles.chipDot} />
                  <SairaText style={styles.chipText}>Food</SairaText>
                </View>
                <View style={styles.chip}>
                  <View style={styles.chipDot} />
                  <SairaText style={styles.chipText}>Transport</SairaText>
                </View>
                <View style={styles.chip}>
                  <View style={styles.chipDot} />
                  <SairaText style={styles.chipText}>Savings</SairaText>
                </View>
              </View>
            </LinearGradient>
          </Animated.View>
        </View>

        <Animated.View style={[styles.bottom, reveal(2)]}>
          <PrimaryButton
            title="Get Started"
            onPress={() => router.push("/onboarding/1")}
          />
          <SecondaryButton
            title="I already have an account"
            onPress={() => router.push("/auth/login")}
          />
          <SairaText style={styles.footnote}>
            Private by default • Stored securely on your device
          </SairaText>
        </Animated.View>
      </View>
    </Screen>
  );
}
