import { Easing, StyleSheet } from "react-native";
import { colors, fontFamily, radius, spacing } from "../../theme";

export const SEGMENT_PADDING = 4;
export const SEGMENT_ITEM_HEIGHT = 36;
export const STAGGER_STEP = 40;
export const STAGGER_MAX = 8;
export const ACTIVITY_EASE = Easing.out(Easing.cubic);

export const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  hero: { gap: spacing.xs },
  summaryTile: { flex: 1, minWidth: 0, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderSubtle, backgroundColor: colors.cardNeutral },
  tile: { minWidth: 0, padding: spacing.md, gap: 6 },
  segment: {
    height: SEGMENT_ITEM_HEIGHT + SEGMENT_PADDING * 2,
    flexDirection: "row",
    padding: SEGMENT_PADDING,
    borderRadius: radius.full,
    backgroundColor: colors.backgroundElevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segmentIndicator: { position: "absolute", top: SEGMENT_PADDING, left: SEGMENT_PADDING, height: SEGMENT_ITEM_HEIGHT, borderRadius: radius.full, overflow: "hidden" },
  segmentItem: { flex: 1, height: SEGMENT_ITEM_HEIGHT },
  segmentLayer: { position: "absolute", top: 0, left: 0, right: 0, height: SEGMENT_ITEM_HEIGHT, alignItems: "center", justifyContent: "center" },
  segmentText: { fontFamily: fontFamily.semiBold, fontSize: 13 },
  sectionHead: { gap: 2, marginTop: spacing.xs },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  feed: { gap: spacing.lg },
  group: { gap: spacing.xs },
  daySummary: { gap: spacing.sm },
  daySummaryRow: { flexDirection: "row", gap: spacing.sm },
  daySummaryCard: { flex: 1, minWidth: 0, minHeight: 78, justifyContent: "space-between", padding: spacing.md, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderSubtle },
  incomeSummaryCard: { backgroundColor: colors.primarySoft },
  expenseSummaryCard: { backgroundColor: colors.expenseCard },
  daySummaryLabelRow: { minWidth: 0, flexDirection: "row", alignItems: "center", gap: spacing.xs },
  daySummaryLabel: { flexShrink: 1, fontFamily: fontFamily.medium, fontSize: 10, letterSpacing: 0.25 },
  daySummaryAmount: { fontFamily: fontFamily.semiBold, fontSize: 18 },
  row: { minHeight: 64, flexDirection: "row", alignItems: "center", gap: spacing.md },
  rowDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  rowIcon: { width: 44, height: 44, borderRadius: 14, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  rowRight: { alignItems: "flex-end", gap: 2 },
  categoryGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
});
