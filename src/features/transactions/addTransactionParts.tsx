import type { ReactNode } from "react";
import { Pressable, StyleSheet } from "react-native";
import { ChevronDown } from "lucide-react-native";
import { SairaText as Text } from "../../components/SairaText";
import { colors, fontFamily, radius, sizes, spacing, typography } from "../../theme";

export function formatIndianAmount(value: string) {
  const [integer = "", decimal] = value.split(".");
  const groupedInteger = integer.length > 3
    ? `${integer.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",")},${integer.slice(-3)}`
    : integer;
  return decimal === undefined ? groupedInteger : `${groupedInteger}.${decimal}`;
}

export function OptionRow({ icon, label, value, onPress }: { icon: ReactNode; label: string; value: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${value}`} onPress={onPress} style={styles.optionRow}>
      {icon}
      <Text style={styles.optionLabel}>{label}</Text>
      <Text style={styles.optionValue}>{value}</Text>
      <ChevronDown size={16} color={colors.textMuted} />
    </Pressable>
  );
}

export const styles = StyleSheet.create({
  keyboardContainer: { flex: 1 },
  screenContent: { paddingHorizontal: spacing.screen, paddingTop: spacing.md, paddingBottom: spacing.xxxl, gap: spacing.lg },
  header: { minHeight: sizes.header, flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: spacing.xxs },
  headerSpacer: { width: sizes.touchTarget },
  title: { color: colors.text, ...typography.title },
  segment: { flexDirection: "row", borderRadius: radius.pill, backgroundColor: colors.cardNeutral, padding: 4, gap: 4 },
  segmentItem: { flex: 1, minHeight: 38, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  segmentSelected: { backgroundColor: colors.primary },
  segmentLabel: { color: colors.textMuted, ...typography.caption },
  segmentLabelSelected: { color: colors.onPrimary, fontFamily: fontFamily.semiBold },
  amountCard: { alignItems: "center", justifyContent: "center", paddingVertical: 20, minHeight: 140, gap: 8, borderWidth: 1, borderColor: colors.borderSubtle },
  amountCardFocused: { borderColor: colors.primaryBright },
  amountLabel: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 14, lineHeight: 20, textAlign: "center" },
  muted: { color: colors.textMuted, ...typography.caption },
  amountRow: { flexDirection: "row", alignItems: "baseline", justifyContent: "center", gap: 7 },
  rupee: { color: colors.textMuted, fontFamily: fontFamily.bold, fontSize: 32 },
  amountInput: { minHeight: 60, borderWidth: 0, backgroundColor: "transparent", textAlign: "left", padding: 0, color: colors.text, fontFamily: fontFamily.bold, fontSize: 48 },
  fieldGroup: { gap: spacing.sm },
  label: { color: colors.textSecondary, ...typography.bodyMedium },
  categoryGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  category: { width: "23%", minHeight: 62, flexGrow: 1, borderRadius: radius.md, backgroundColor: colors.cardNeutral, borderColor: colors.borderSubtle, borderWidth: 1, alignItems: "center", justifyContent: "center", gap: 2 },
  categorySelected: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  categoryName: { color: colors.textMuted, ...typography.small },
  categoryNameSelected: { color: colors.primary },
  optionsCard: { paddingHorizontal: spacing.md, paddingVertical: 2, gap: 0 },
  optionRow: { minHeight: sizes.touchTarget, flexDirection: "row", alignItems: "center", gap: spacing.sm, borderBottomColor: colors.borderSubtle, borderBottomWidth: StyleSheet.hairlineWidth },
  optionLabel: { color: colors.textSecondary, ...typography.caption, flex: 1 },
  optionValue: { color: colors.text, ...typography.caption },
  option: { minHeight: 52, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.borderSubtle },
  optionText: { color: colors.text, ...typography.body },
});
