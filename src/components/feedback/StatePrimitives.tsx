import { useEffect, useState, type ReactNode } from "react";
import { Animated, StyleSheet } from "react-native";

import { SairaText as Text } from "../SairaText";
import { Card } from "../cards/CardPrimitives";
import { Action } from "../buttons/ActionButtons";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { colors, radius, spacing, typography } from "../../theme";

export function SkeletonBlock({
  width = "100%",
  height = 18,
  radiusValue = radius.md,
}: {
  width?: number | `${number}%`;
  height?: number;
  radiusValue?: number;
}) {
  const [opacity] = useState(() => new Animated.Value(0.55));
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion) {
      opacity.setValue(0.72);
      return;
    }
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.95,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.55,
          duration: 700,
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [opacity, reducedMotion]);

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width,
        height,
        borderRadius: radiusValue,
        backgroundColor: colors.skeletonHighlight,
        opacity,
      }}
    />
  );
}

export function SkeletonCard({ rows = 3 }: { rows?: number }) {
  return (
    <Card>
      <SkeletonBlock width="52%" height={16} />
      <SkeletonBlock height={28} />
      {Array.from({ length: rows }, (_, i) => (
        <SkeletonBlock
          key={i}
          width={`${Math.max(30, 84 - i * 6)}%`}
          height={12}
        />
      ))}
    </Card>
  );
}

export function EmptyState({
  title,
  detail,
  action,
}: {
  title: string;
  detail: string;
  action?: ReactNode;
}) {
  return (
    <Card style={s.emptyCard}>
      <Text style={s.emptyTitle}>{title}</Text>
      <Text style={s.emptyDetail}>{detail}</Text>
      {action}
    </Card>
  );
}

export function ErrorState({
  title = "Something went wrong",
  detail = "Please try again in a moment.",
  onRetry,
}: {
  title?: string;
  detail?: string;
  onRetry?: () => void;
}) {
  return (
    <Card style={s.errorCard}>
      <Text style={s.errorTitle}>{title}</Text>
      <Text style={s.errorDetail}>{detail}</Text>
      {onRetry ? <Action title="Try again" secondary onPress={onRetry} /> : null}
    </Card>
  );
}

const s = StyleSheet.create({
  emptyCard: { alignItems: "center", paddingVertical: spacing.xl },
  emptyTitle: { color: colors.text, textAlign: "center", ...typography.heading },
  emptyDetail: { color: colors.textMuted, textAlign: "center", ...typography.body },
  errorCard: { alignItems: "center" },
  errorTitle: { color: colors.expense, textAlign: "center", ...typography.heading },
  errorDetail: {
    color: colors.textSecondary,
    textAlign: "center",
    ...typography.body,
  },
});
