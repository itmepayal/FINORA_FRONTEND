import { type ReactNode } from "react";
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { SairaText as Text } from "../SairaText";
import {
  colors,
  gradientDirections,
  gradients,
  radius,
  spacing,
  typography,
} from "../../theme";

export function Card({
  children,
  style,
  gradient,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  gradient?: readonly [string, string];
}) {
  return (
    <LinearGradient
      colors={gradient ?? gradients.card}
      {...gradientDirections.card}
      style={[s.card, style]}
    >
      {children}
    </LinearGradient>
  );
}

export function HeroCard({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Card gradient={gradients.hero} style={style}>
      {children}
    </Card>
  );
}

export function StatBox({
  label,
  value,
  detail,
  style,
}: {
  label: string;
  value: string;
  detail?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Card style={[s.statBox, style]}>
      <Text style={s.statLabel}>{label}</Text>
      <Text style={s.statValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      {detail ? <Text style={s.statDetail}>{detail}</Text> : null}
    </Card>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: colors.cardNeutral,
    borderColor: colors.borderSubtle,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: spacing.lg,
    gap: spacing.md,
  },
  statBox: { flex: 1, gap: spacing.xs },
  statLabel: { color: colors.textSecondary, ...typography.caption },
  statValue: { color: colors.text, ...typography.heading },
  statDetail: { color: colors.textMuted, ...typography.caption },
});
