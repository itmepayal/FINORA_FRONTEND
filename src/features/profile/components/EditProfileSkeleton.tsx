import { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { Card } from "../../../components/ui";
import { useReducedMotion } from "../../../hooks/useReducedMotion";
import { colors, radius, sizes, spacing } from "../../../theme";

export function EditProfileSkeleton() {
  const reducedMotion = useReducedMotion();
  const pulse = useRef(new Animated.Value(reducedMotion ? 0.65 : 0.45)).current;

  useEffect(() => {
    if (reducedMotion) {
      pulse.setValue(0.65);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.9,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.45,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, reducedMotion]);

  const pulseStyle = { opacity: pulse };

  return (
    <>
      <Card style={s.heroCard}>
        <Animated.View style={[s.avatarPlaceholder, pulseStyle]} />
        <Animated.View style={[s.namePlaceholder, pulseStyle]} />
        <Animated.View style={[s.emailPlaceholder, pulseStyle]} />
        <Animated.View style={[s.badgePlaceholder, pulseStyle]} />
      </Card>

      <Card style={s.formCard}>
        <View style={s.fieldBlock}>
          <Animated.View style={[s.labelPlaceholder, { width: 78 }, pulseStyle]} />
          <Animated.View style={[s.inputPlaceholder, pulseStyle]} />
        </View>

        <View style={s.fieldBlock}>
          <Animated.View style={[s.labelPlaceholder, { width: 44 }, pulseStyle]} />
          <Animated.View style={[s.inputPlaceholder, pulseStyle]} />
          <Animated.View style={[s.descPlaceholder, pulseStyle]} />
        </View>

        <View style={s.fieldBlock}>
          <Animated.View style={[s.labelPlaceholder, { width: 112 }, pulseStyle]} />
          <Animated.View style={[s.inputPlaceholder, pulseStyle]} />
        </View>
      </Card>

      <Animated.View style={[s.buttonPlaceholder, pulseStyle]} />
    </>
  );
}

const s = StyleSheet.create({
  heroCard: {
    alignItems: "center",
    paddingVertical: spacing.lg,
    gap: spacing.xs,
  },
  avatarPlaceholder: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.cardElevated,
    marginBottom: spacing.sm,
  },
  namePlaceholder: {
    width: 148,
    height: 22,
    borderRadius: radius.sm,
    backgroundColor: colors.cardElevated,
  },
  emailPlaceholder: {
    width: 192,
    height: 14,
    borderRadius: radius.xs,
    backgroundColor: colors.cardElevated,
  },
  badgePlaceholder: {
    width: 136,
    height: 26,
    borderRadius: radius.pill,
    backgroundColor: colors.cardElevated,
    marginTop: spacing.xs,
  },
  formCard: {
    gap: spacing.md,
  },
  fieldBlock: {
    gap: spacing.xs,
  },
  labelPlaceholder: {
    height: 13,
    borderRadius: radius.xs,
    backgroundColor: colors.cardElevated,
  },
  inputPlaceholder: {
    height: sizes.input,
    borderRadius: radius.input,
    backgroundColor: colors.cardElevated,
  },
  descPlaceholder: {
    width: 210,
    height: 12,
    borderRadius: radius.xs,
    backgroundColor: colors.cardElevated,
  },
  buttonPlaceholder: {
    height: sizes.button,
    borderRadius: radius.lg,
    backgroundColor: colors.cardElevated,
  },
});
