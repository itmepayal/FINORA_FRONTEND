import { StyleSheet, View } from "react-native";
import type { LucideIcon } from "lucide-react-native";
import { SairaText as Text } from "../../components/SairaText";
import { colors, fontFamily, radius, sizes, spacing, typography } from "../../theme";

export function SummaryCard({ label, value, color, icon: Icon }: {
  label: string;
  value: string;
  color: string;
  icon: LucideIcon;
}) {
  return (
    <View style={styles.summaryCard}>
      <View style={styles.summaryHead}>
        <Icon size={16} color={color} />
        <Text style={styles.subtle}>{label}</Text>
      </View>
      <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.summaryAmount, { color }]}>
        {value}
      </Text>
    </View>
  );
}

export const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: 0.75 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  header: { minHeight: sizes.header, flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: { width: sizes.avatar, height: sizes.avatar, borderRadius: radius.pill, alignItems: "center", justifyContent: "center", backgroundColor: colors.primary },
  avatarText: { color: colors.onPrimary, fontFamily: fontFamily.bold, fontSize: 14 },
  iconButton: { width: sizes.touchTarget, height: sizes.touchTarget, borderRadius: radius.pill, alignItems: "center", justifyContent: "center", backgroundColor: colors.cardNeutral },
  greeting: { color: colors.text, ...typography.bodyMedium },
  subtle: { color: colors.textMuted, ...typography.small },
  label: { color: colors.textMuted, ...typography.caption },
  link: { color: colors.primary, ...typography.caption },
  sectionTitle: { color: colors.text, ...typography.heading },
  balanceCard: { backgroundColor: colors.onboarding.card, borderColor: colors.onboarding.border, padding: spacing.lg, gap: spacing.xs },
  balance: { color: colors.onboarding.text, fontFamily: fontFamily.bold, fontSize: 34, lineHeight: 42 },
  divider: { height: 1, backgroundColor: colors.dividerOnDark },
  safeAmount: { color: colors.onboarding.text, ...typography.numericSmall, fontSize: 14 },
  summaryRow: { flexDirection: "row", gap: spacing.sm },
  summaryCard: { flex: 1, padding: spacing.md, gap: 6, borderRadius: radius.card, borderWidth: 1, borderColor: colors.borderSubtle, backgroundColor: colors.cardNeutral },
  summaryHead: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  summaryAmount: { ...typography.summary },
  chartCard: { padding: spacing.md, gap: spacing.sm },
  chartWrap: { height: 112, justifyContent: "center", overflow: "hidden" },
  gridLines: { position: "absolute", left: 0, right: 0, top: 4, bottom: 4, justifyContent: "space-between" },
  gridLine: { height: 1, backgroundColor: colors.borderSubtle, opacity: 0.6 },
  axisLabel: { color: colors.textMuted, ...typography.small },
  segment: { flexDirection: "row", padding: 4, gap: 4, borderRadius: radius.md, backgroundColor: colors.imageOverlay },
  segmentItem: { flex: 1, minHeight: 34, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  segmentActive: { backgroundColor: colors.primary },
  segmentText: { color: colors.textMuted, ...typography.chip },
  segmentTextActive: { color: colors.onPrimary, fontFamily: fontFamily.semiBold },
  transactionCard: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, gap: 0 },
  empty: { alignItems: "center", paddingVertical: spacing.xl, gap: spacing.xs },
  budgetCard: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.md, borderRadius: radius.card, borderWidth: 1, borderColor: colors.borderSubtle, backgroundColor: colors.cardNeutral },
  budgetIcon: { width: 40, height: 40, borderRadius: radius.md, alignItems: "center", justifyContent: "center", backgroundColor: colors.primarySoft },
});
