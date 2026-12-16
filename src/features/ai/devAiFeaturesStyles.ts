import { StyleSheet } from "react-native";
import { colors, fontFamily, radius, spacing, typography } from "../../theme";

export const devAiFeaturesStyles = StyleSheet.create({
  devNotice: { flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: spacing.md, borderColor: colors.borderSubtle },
  noticeText: { flex: 1, color: colors.textSecondary, ...typography.caption },
  search: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.md, borderWidth: 1, borderColor: colors.borderSubtle, borderRadius: radius.input, backgroundColor: colors.card },
  searchInput: { flex: 1, minHeight: 46, padding: 0, color: colors.text, ...typography.body },
  categories: { gap: spacing.xs, paddingVertical: spacing.xs },
  results: { color: colors.textMuted, ...typography.caption },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  featureCard: { width: "48%", flexGrow: 1, minWidth: 150, minHeight: 270, gap: spacing.xs, padding: spacing.md },
  cardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.xs },
  iconBox: { width: 42, height: 42, alignItems: "center", justifyContent: "center", borderRadius: radius.md, backgroundColor: colors.primarySoft },
  unavailableIcon: { backgroundColor: colors.cardElevated },
  categoryBadge: { paddingHorizontal: spacing.xs, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: colors.primarySoft },
  mutedBadge: { backgroundColor: colors.cardElevated },
  categoryText: { color: colors.primary, ...typography.small },
  mutedText: { color: colors.textMuted },
  featureTitle: { color: colors.text, ...typography.bodyMedium, fontFamily: fontFamily.semiBold },
  description: { color: colors.textSecondary, ...typography.caption },
  categoryLabel: { color: colors.primary, ...typography.small, fontFamily: fontFamily.medium },
  route: { color: colors.textMuted, ...typography.small },
  openButton: { minHeight: 40, marginTop: "auto", flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.borderSubtle, paddingTop: spacing.xs },
  openLabel: { color: colors.primary, ...typography.button, fontFamily: fontFamily.medium },
  empty: { gap: spacing.xs, padding: spacing.lg },
  pressed: { opacity: 0.72 },
});
