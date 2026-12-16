import { StyleSheet, View } from "react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { colors, radius, spacing, typography } from "../../../theme";
import type { PasswordStrengthResult } from "../types/password.types";

const LEVEL_COLORS = {
  weak: colors.expense,
  fair: colors.warning,
  good: colors.primary,
  strong: colors.primary,
} as const;

export function PasswordStrengthIndicator({ strength }: { strength: PasswordStrengthResult }) {
  if (strength.score === 0) return null;
  const activeColor = LEVEL_COLORS[strength.level];

  return (
    <View style={styles.container} accessibilityLiveRegion="polite">
      <View style={styles.bars}>
        {[1, 2, 3, 4].map((segment) => (
          <View
            key={segment}
            style={[
              styles.bar,
              { backgroundColor: segment <= strength.score ? activeColor : colors.borderSubtle },
            ]}
          />
        ))}
      </View>
      <Text style={[styles.label, { color: activeColor }]}>
        Password strength: {strength.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  bars: { flexDirection: "row", gap: spacing.xs },
  bar: { flex: 1, height: 4, borderRadius: radius.pill },
  label: { ...typography.caption },
});
