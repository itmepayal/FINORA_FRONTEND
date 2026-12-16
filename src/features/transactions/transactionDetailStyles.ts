import { StyleSheet } from "react-native";
import { colors, fontFamily, radius, sizes, spacing, typography } from "../../theme";

export const transactionDetailStyles = StyleSheet.create({
  readOnlyNote: { color: colors.textMuted, ...typography.caption, marginTop: spacing.xs },
  hero: { alignItems: "center", paddingVertical: spacing.xl, gap: spacing.sm, borderColor: colors.onboarding.border },
  loadingCard: { minHeight: 250, alignItems: "center", justifyContent: "center", gap: spacing.md },
  loadingDetails: { gap: spacing.md, padding: spacing.md },
  skeletonIcon: { width: 64, height: 64, borderRadius: radius.xxl, backgroundColor: colors.cardElevated },
  skeletonTitle: { width: "48%", height: 16, borderRadius: radius.pill, backgroundColor: colors.cardElevated },
  skeletonAmount: { width: "64%", height: 34, borderRadius: radius.md, backgroundColor: colors.cardElevated },
  skeletonMeta: { width: "42%", height: 12, borderRadius: radius.pill, backgroundColor: colors.cardElevated },
  skeletonRow: { height: 40, borderRadius: radius.md, backgroundColor: colors.cardElevated },
  heroIcon: { width: 64, height: 64, borderRadius: radius.xxl, alignItems: "center", justifyContent: "center" },
  heroName: { color: colors.text, ...typography.heading4, textAlign: "center" },
  heroAmount: { alignSelf: "stretch", textAlign: "center", fontFamily: fontFamily.bold, fontSize: 36 },
  heroDateRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: spacing.xs, marginTop: spacing.xs },
  heroMeta: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 12 },
  badge: { flexDirection: "row", alignItems: "center", gap: spacing.xs, paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radius.pill },
  badgeText: { fontFamily: fontFamily.medium, fontSize: 12 },
  details: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, gap: 0 },
  row: { minHeight: sizes.listRow, flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.sm },
  rowDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  rowIcon: { width: 36, height: 36, borderRadius: radius.md, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" },
  rowBody: { flex: 1, minWidth: 0, gap: 2 },
  idValue: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 12, letterSpacing: 0.5 },
  pressed: { opacity: 0.7 },
  actions: { gap: spacing.md },
});
