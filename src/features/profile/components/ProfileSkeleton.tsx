import { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { Card, Screen, Title } from "../../../components/ui";
import { useReducedMotion } from "../../../hooks/useReducedMotion";
import { useTranslation } from "../../../i18n";
import { colors, radius, sizes, spacing } from "../../../theme";
import { styles as sharedStyles } from "../../../components/shared/ManagementScreenShared";

const MENU_LABEL_WIDTHS = [108, 146, 86, 134, 118, 96, 124] as const;

export function ProfileSkeleton() {
  const { t } = useTranslation();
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
    <Screen>
      <Title title={t("profile.title")} back fallback="/(tabs)" />

      <View style={sharedStyles.profileHeader}>
        <Animated.View style={[s.avatarPlaceholder, pulseStyle]} />
        <Animated.View style={[s.namePlaceholder, pulseStyle]} />
        <Animated.View style={[s.emailPlaceholder, pulseStyle]} />
      </View>

      <View style={sharedStyles.threeCols}>
        {[0, 1, 2].map((col) => (
          <Card key={col} style={sharedStyles.stat}>
            <Animated.View style={[s.statValPlaceholder, pulseStyle]} />
            <Animated.View style={[s.statLabelPlaceholder, pulseStyle]} />
          </Card>
        ))}
      </View>

      <Card style={{ paddingVertical: spacing.xs }}>
        {MENU_LABEL_WIDTHS.map((width, idx, arr) => (
          <View
            key={idx}
            style={[s.menuRow, idx < arr.length - 1 && s.menuRowDivider]}
          >
            <Animated.View style={[s.menuIconPlaceholder, pulseStyle]} />
            <View style={{ flex: 1 }}>
              <Animated.View style={[s.menuLabelPlaceholder, { width }, pulseStyle]} />
            </View>
            <Animated.View style={[s.chevronPlaceholder, pulseStyle]} />
          </View>
        ))}
      </Card>

      <Animated.View style={[s.actionPlaceholder, pulseStyle]} />
    </Screen>
  );
}

const s = StyleSheet.create({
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
    marginBottom: 4,
  },
  emailPlaceholder: {
    width: 192,
    height: 14,
    borderRadius: radius.xs,
    backgroundColor: colors.cardElevated,
  },
  statValPlaceholder: {
    width: 36,
    height: 22,
    borderRadius: radius.xs,
    backgroundColor: colors.cardElevated,
    marginBottom: 4,
  },
  statLabelPlaceholder: {
    width: 48,
    height: 12,
    borderRadius: radius.xs,
    backgroundColor: colors.cardElevated,
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    minHeight: sizes.listRow,
    paddingVertical: spacing.sm,
  },
  menuRowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderSubtle,
  },
  menuIconPlaceholder: {
    width: sizes.avatar,
    height: sizes.avatar,
    borderRadius: radius.md,
    backgroundColor: colors.cardElevated,
  },
  menuLabelPlaceholder: {
    height: 15,
    borderRadius: radius.xs,
    backgroundColor: colors.cardElevated,
  },
  chevronPlaceholder: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.cardElevated,
  },
  actionPlaceholder: {
    height: sizes.button,
    borderRadius: radius.lg,
    backgroundColor: colors.cardElevated,
  },
});
