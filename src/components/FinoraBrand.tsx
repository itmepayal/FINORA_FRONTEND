import { useEffect, useRef } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  View,
  type ViewStyle,
} from "react-native";
import Svg, { Path } from "react-native-svg";
import { SairaText as Text } from "./SairaText";
import { fontFamily, colors } from "../theme";

const AnimatedPath = Animated.createAnimatedComponent(Path);

const STEM = "M25.7 45.2c-.6-11.5 1.6-22.1 10.8-32.8";
const LEAF_LEFT =
  "M27.1 28.1C13.5 28.5 7.9 20.2 9.5 9.1c11.7-.4 19.6 5.1 19.3 16.2";
const LEAF_RIGHT =
  "M27.3 35.1C27.7 22 35.2 15.9 46 17.1c.5 10.5-5.1 18.1-16.9 19.4";
const VEINS =
  "M12.9 13.6c4.4 4.5 8.6 7.7 13.8 10.2M42.1 21.2c-4.6 3.5-8.3 7.2-12 11.4";

const STEM_LENGTH = 40; // stem path se thoda bada, taaki dash poora cover kare
const VEIN_OPACITY = 0.55;

/* -------------------------------------------------------------------------- */
/*  Static leaf (jahan animation nahi chahiye, jaise icons / small spots)      */
/* -------------------------------------------------------------------------- */

export function FinoraLeaf({ size = 60 }: { size?: number }) {
  const color = colors.onboarding.primary;
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 52 52"
      accessibilityLabel="Finora leaf logo"
    >
      <Path
        d={STEM}
        fill="none"
        stroke={color}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <Path d={LEAF_LEFT} fill={color} />
      <Path d={LEAF_RIGHT} fill={color} />
      <Path
        d={VEINS}
        fill="none"
        stroke={colors.onboarding.background}
        strokeOpacity={VEIN_OPACITY}
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </Svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  Animated leaf                                                              */
/* -------------------------------------------------------------------------- */

type AnimatedLeafProps = {
  size: number;
  stem: Animated.Value; // 0 -> 1
  leafLeft: Animated.Value; // 0 -> 1
  leafRight: Animated.Value; // 0 -> 1
  veins: Animated.Value; // 0 -> 1
};

function AnimatedLeaf({
  size,
  stem,
  leafLeft,
  leafRight,
  veins,
}: AnimatedLeafProps) {
  const color = colors.onboarding.primary;

  const dashOffset = stem.interpolate({
    inputRange: [0, 1],
    outputRange: [STEM_LENGTH, 0],
  });
  const veinOpacity = veins.interpolate({
    inputRange: [0, 1],
    outputRange: [0, VEIN_OPACITY],
  });

  return (
    <Svg width={size} height={size} viewBox="0 0 52 52">
      <AnimatedPath
        d={STEM}
        fill="none"
        stroke={color}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeDasharray={`${STEM_LENGTH} ${STEM_LENGTH}`}
        strokeDashoffset={dashOffset}
      />
      <AnimatedPath d={LEAF_LEFT} fill={color} fillOpacity={leafLeft} />
      <AnimatedPath d={LEAF_RIGHT} fill={color} fillOpacity={leafRight} />
      <AnimatedPath
        d={VEINS}
        fill="none"
        stroke={colors.onboarding.background}
        strokeOpacity={veinOpacity}
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </Svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  Logo                                                                       */
/* -------------------------------------------------------------------------- */

type FinoraLogoProps = {
  style?: ViewStyle;
  wordmark?: boolean;
  markSize?: number;
  /** Intro animation chalani hai ya nahi (default true) */
  animated?: boolean;
  /** Intro ke baad halka sway/breathing loop (default true) */
  idleLoop?: boolean;
  /** Animation shuru hone se pehle delay (ms) */
  delay?: number;
  /** Intro animation khatam hone par call hota hai */
  onAnimationComplete?: () => void;
};

export function FinoraLogo({
  style,
  wordmark = true,
  markSize = 58,
  animated = true,
  idleLoop = true,
  delay = 0,
  onAnimationComplete,
}: FinoraLogoProps) {
  const initial = animated ? 0 : 1;

  const stem = useRef(new Animated.Value(initial)).current;
  const leafLeft = useRef(new Animated.Value(initial)).current;
  const leafRight = useRef(new Animated.Value(initial)).current;
  const veins = useRef(new Animated.Value(initial)).current;

  const markScale = useRef(new Animated.Value(animated ? 0.82 : 1)).current;
  const markOpacity = useRef(new Animated.Value(initial)).current;
  const wordOpacity = useRef(new Animated.Value(initial)).current;
  const wordShift = useRef(new Animated.Value(animated ? 12 : 0)).current;
  const sway = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let cancelled = false;
    let intro: Animated.CompositeAnimation | undefined;
    let loop: Animated.CompositeAnimation | undefined;

    const finalize = () => {
      stem.setValue(1);
      leafLeft.setValue(1);
      leafRight.setValue(1);
      veins.setValue(1);
      markScale.setValue(1);
      markOpacity.setValue(1);
      wordOpacity.setValue(1);
      wordShift.setValue(0);
    };

    const startIdle = () => {
      if (!idleLoop || cancelled) return;
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(sway, {
            toValue: 1,
            duration: 2600,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(sway, {
            toValue: 0,
            duration: 2600,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ]),
      );
      loop.start();
    };

    const run = async () => {
      let reduceMotion = false;
      try {
        reduceMotion = await AccessibilityInfo.isReduceMotionEnabled();
      } catch {}
      if (cancelled) return;

      if (!animated || reduceMotion) {
        finalize();
        onAnimationComplete?.();
        return;
      }

      const fade = (value: Animated.Value, duration: number, native = false) =>
        Animated.timing(value, {
          toValue: 1,
          duration,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: native,
        });

      intro = Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          fade(markOpacity, 300, true),
          Animated.spring(markScale, {
            toValue: 1,
            friction: 7,
            tension: 60,
            useNativeDriver: true,
          }),
          Animated.sequence([
            Animated.timing(stem, {
              toValue: 1,
              duration: 650,
              easing: Easing.inOut(Easing.cubic),
              useNativeDriver: false,
            }),
            Animated.stagger(180, [fade(leafLeft, 420), fade(leafRight, 420)]),
            fade(veins, 350),
          ]),
        ]),
        Animated.parallel([
          fade(wordOpacity, 500, true),
          Animated.timing(wordShift, {
            toValue: 0,
            duration: 500,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
      ]);

      intro.start(({ finished }) => {
        if (!finished || cancelled) return;
        onAnimationComplete?.();
        startIdle();
      });
    };

    run().then(() => {
      if (!animated && !cancelled) startIdle();
    });

    return () => {
      cancelled = true;
      intro?.stop();
      loop?.stop();
    };
  }, [animated, idleLoop, delay]);

  const rotate = sway.interpolate({
    inputRange: [0, 1],
    outputRange: ["-2.5deg", "2.5deg"],
  });
  const lift = sway.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -2],
  });

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="Finora logo"
      style={[{ alignItems: "center", gap: 12 }, style]}
    >
      <Animated.View
        style={{
          opacity: markOpacity,
          transform: [{ scale: markScale }, { translateY: lift }, { rotate }],
        }}
      >
        <AnimatedLeaf
          size={markSize}
          stem={stem}
          leafLeft={leafLeft}
          leafRight={leafRight}
          veins={veins}
        />
      </Animated.View>

      {wordmark ? (
        <Animated.View
          style={{
            opacity: wordOpacity,
            transform: [{ translateY: wordShift }],
          }}
        >
          <Text
            style={{
              color: colors.onboarding.text,
              fontFamily: fontFamily.semiBold,
              fontSize: 30,
              letterSpacing: 1.2,
            }}
          >
            finora
          </Text>
        </Animated.View>
      ) : null}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*  Reusable branded loader (startup, auth restore, full-screen loading)      */
/* -------------------------------------------------------------------------- */

export function FinoraLoader({
  size = 44,
  label,
  fullScreen = false,
  style,
}: {
  size?: number;
  label?: string;
  fullScreen?: boolean;
  style?: ViewStyle;
}) {
  const pulse = useRef(new Animated.Value(0.65)).current;

  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduced) => {
        if (reduced) {
          pulse.setValue(1);
          return;
        }
        loop = Animated.loop(
          Animated.sequence([
            Animated.timing(pulse, {
              toValue: 1,
              duration: 750,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
            Animated.timing(pulse, {
              toValue: 0.6,
              duration: 750,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
          ]),
        );
        loop.start();
      })
      .catch(() => {
        pulse.setValue(1);
      });

    return () => {
      loop?.stop();
    };
  }, [pulse]);

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label || "Loading Finora"}
      style={[
        {
          alignItems: "center",
          justifyContent: "center",
          gap: 12,
          ...(fullScreen
            ? { flex: 1, backgroundColor: colors.background }
            : {}),
        },
        style,
      ]}
    >
      <Animated.View style={{ opacity: pulse }}>
        <FinoraLeaf size={size} />
      </Animated.View>
      {label ? (
        <Text
          style={{
            color: colors.textSecondary,
            fontFamily: fontFamily.medium,
            fontSize: 13,
          }}
        >
          {label}
        </Text>
      ) : null}
    </View>
  );
}
