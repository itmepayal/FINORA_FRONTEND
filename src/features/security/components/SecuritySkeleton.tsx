import { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Card } from "../../../components/ui";
import { useReducedMotion } from "../../../hooks/useReducedMotion";
import { colors, radius, sizes, spacing } from "../../../theme";

export function SecuritySkeleton() {
  const insets = useSafeAreaInsets();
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
      <Card style={s.statusCard}>
        <Animated.View style={[s.avatarIconBox, pulseStyle]} />
        <View style={s.flexCol}>
          <Animated.View style={[s.titleLine, { width: 132 }, pulseStyle]} />
          <Animated.View style={[s.subLine, { width: 168 }, pulseStyle]} />
        </View>
      </Card>

      <Card style={s.linksCard}>
        <View style={[s.toggleRow, s.rowDivider]}>
          <Animated.View style={[s.eventIconBox, pulseStyle]} />
          <View style={s.flexCol}>
            <Animated.View style={[s.titleLine, { width: 88 }, pulseStyle]} />
            <Animated.View style={[s.subLine, { width: 196 }, pulseStyle]} />
          </View>
          <Animated.View style={[s.togglePill, pulseStyle]} />
        </View>
        <View style={s.linkRow}>
          <Animated.View style={[s.avatarIconBox, pulseStyle]} />
          <View style={s.flexCol}>
            <Animated.View style={[s.titleLine, { width: 124 }, pulseStyle]} />
            <Animated.View style={[s.subLine, { width: 184 }, pulseStyle]} />
          </View>
          <Animated.View style={[s.chevronBox, pulseStyle]} />
        </View>
      </Card>

      <Card style={s.linksCard}>
        <View style={s.linkRow}>
          <Animated.View style={[s.avatarIconBox, pulseStyle]} />
          <View style={s.flexCol}>
            <Animated.View style={[s.titleLine, { width: 116 }, pulseStyle]} />
            <Animated.View style={[s.subLine, { width: 176 }, pulseStyle]} />
          </View>
          <Animated.View style={[s.chevronBox, pulseStyle]} />
        </View>
      </Card>

      <View style={{ paddingBottom: Math.max(insets.bottom, spacing.md) }}>
        <Card style={s.passwordCard}>
          <View style={s.sectionHead}>
            <Animated.View style={[s.avatarIconBox, pulseStyle]} />
            <Animated.View style={[s.headingLine, pulseStyle]} />
          </View>

          <View style={s.fieldBlock}>
            <Animated.View style={[s.labelLine, { width: 118 }, pulseStyle]} />
            <Animated.View style={[s.inputBox, pulseStyle]} />
          </View>

          <View style={s.fieldBlock}>
            <Animated.View style={[s.labelLine, { width: 98 }, pulseStyle]} />
            <Animated.View style={[s.inputBox, pulseStyle]} />
            <Animated.View style={[s.descLine, pulseStyle]} />
          </View>

          <View style={s.fieldBlock}>
            <Animated.View style={[s.labelLine, { width: 118 }, pulseStyle]} />
            <Animated.View style={[s.inputBox, pulseStyle]} />
          </View>

          <View style={s.submitWrap}>
            <Animated.View style={[s.buttonBox, pulseStyle]} />
          </View>
        </Card>
      </View>
    </>
  );
}

const s = StyleSheet.create({
  statusCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
  },
  linksCard: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  passwordCard: {
    padding: spacing.md,
    gap: spacing.md,
  },
  avatarIconBox: {
    width: sizes.avatar,
    height: sizes.avatar,
    borderRadius: radius.md,
    backgroundColor: colors.cardElevated,
  },
  eventIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.cardElevated,
  },
  flexCol: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  toggleRow: {
    minHeight: 61,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  linkRow: {
    minHeight: sizes.listRow,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  rowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderSubtle,
  },
  titleLine: {
    height: 15,
    borderRadius: radius.xs,
    backgroundColor: colors.cardElevated,
  },
  subLine: {
    height: 12,
    borderRadius: radius.xs,
    backgroundColor: colors.cardElevated,
  },
  togglePill: {
    width: 38,
    height: 22,
    borderRadius: 12,
    backgroundColor: colors.cardElevated,
  },
  chevronBox: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.cardElevated,
  },
  sectionHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  headingLine: {
    width: 144,
    height: 18,
    borderRadius: radius.xs,
    backgroundColor: colors.cardElevated,
  },
  fieldBlock: {
    gap: spacing.xs,
  },
  labelLine: {
    height: 13,
    borderRadius: radius.xs,
    backgroundColor: colors.cardElevated,
  },
  inputBox: {
    height: sizes.input,
    borderRadius: radius.input,
    backgroundColor: colors.cardElevated,
  },
  descLine: {
    width: 224,
    height: 12,
    borderRadius: radius.xs,
    backgroundColor: colors.cardElevated,
  },
  submitWrap: {
    marginTop: spacing.xs,
  },
  buttonBox: {
    height: sizes.button,
    borderRadius: radius.lg,
    backgroundColor: colors.cardElevated,
  },
});
