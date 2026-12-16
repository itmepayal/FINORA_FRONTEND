import { StyleSheet, View } from "react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { colors, spacing, typography } from "../../../theme";

export function AuthDivider({ label = "OR" }: { label?: string }) {
  return (
    <View style={styles.row} accessibilityRole="text">
      <View style={styles.line} />
      <Text style={styles.label}>{label}</Text>
      <View style={styles.line} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    marginVertical: spacing.lg,
  },
  line: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.borderSubtle,
  },
  label: {
    color: colors.textMuted,
    ...typography.caption,
    letterSpacing: 0.8,
  },
});
