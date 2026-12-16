import { StyleSheet } from "react-native";
import { colors, fontFamily, radius, sizes, spacing, typography } from "../../theme";

export const STATUS_COLORS = {
  Paid: colors.primary,
  Upcoming: colors.warning,
  Overdue: colors.expense,
} as const;

export const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: 0.7 },
  muted: { color: colors.textMuted, ...typography.caption },
  sectionTitle: { color: colors.text, ...typography.heading5 },
  summaryRow: { flexDirection: "row", gap: spacing.sm },
  summaryBox: {
    flex: 1,
    padding: spacing.md,
    gap: spacing.xs,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.card,
  },
  summaryValue: { ...typography.summaryEmphasis },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  eventCard: { padding: spacing.md, gap: spacing.md },
  eventRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  eventIcon: { width: sizes.avatar, height: sizes.avatar, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  eventName: { color: colors.text, fontFamily: fontFamily.semiBold, fontSize: 15 },
  amountColumn: { alignItems: "flex-end", gap: 4 },
  badge: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xxs, borderRadius: radius.sm },
  badgeText: { ...typography.small, fontFamily: fontFamily.semiBold },
  actions: { gap: spacing.sm },
  payButton: { minHeight: sizes.touchTarget, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm, borderRadius: radius.md, backgroundColor: colors.primary },
  payText: { color: colors.onPrimary, fontFamily: fontFamily.semiBold, fontSize: 14 },
  actionRow: { flexDirection: "row", gap: spacing.sm },
  actionButton: { flex: 1, minHeight: sizes.touchTarget, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.xs, borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderStrong },
  actionText: { ...typography.chip },
  emptyCard: { alignItems: "center", paddingVertical: spacing.xl, gap: spacing.sm },
});
