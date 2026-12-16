import { StyleSheet, View } from "react-native";
import { Check, Circle } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { colors, spacing, typography } from "../../../theme";
import type { PasswordRequirementCheck } from "../types/password.types";

export function PasswordRequirements({ checks }: { checks: PasswordRequirementCheck[] }) {
  return (
    <View style={styles.container}>
      {checks.map((item) => (
        <View key={item.id} style={styles.row}>
          {item.met ? (
            <Check size={14} color={colors.primary} />
          ) : (
            <Circle size={12} color={colors.textMuted} />
          )}
          <Text style={[styles.text, item.met && styles.textMet]}>
            {item.label}
            {item.required ? " (required)" : ""}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs, paddingTop: spacing.xxs },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  text: { color: colors.textMuted, ...typography.caption },
  textMet: { color: colors.textSecondary },
});
