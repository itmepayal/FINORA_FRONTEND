import { StyleSheet } from "react-native";import { colors, fontFamily, radius, spacing, typography } from "../../theme";
export { IconButton, Sheet } from "./ModalPrimitives";


export const formatDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export const dateAfterDays = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return formatDate(date);
};

export const parseMoney = (raw: string) => Number(raw.replace(/[₹,\s]/g, ""));

export const monthName = (date: Date) =>
  date.toLocaleDateString("en-IN", { month: "long", year: "numeric" });


export const styles = StyleSheet.create({
  body: { color: colors.textSecondary, ...typography.body },
  bodyMedium: { color: colors.text, ...typography.bodyMedium },
  muted: { color: colors.textMuted, ...typography.caption },
  sectionTitle: { color: colors.text, ...typography.heading },
  link: { color: colors.primary, ...typography.caption },
  dangerText: { color: colors.expense, ...typography.caption },
  monthHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  calendarGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-start",
  },
  weekDay: {
    width: `${100 / 7}%`,
    textAlign: "center",
    color: colors.textMuted,
    ...typography.caption,
    paddingVertical: 7,
  },
  dayCell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
  },
  selectedDay: { backgroundColor: colors.primary },
  dayText: { color: colors.textSecondary, ...typography.bodyMedium },
  eventDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.primary,
    position: "absolute",
    bottom: 4,
  },
  sectionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  eventRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  eventIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  inlineActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: spacing.md,
    paddingTop: spacing.sm,
  },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  twoCols: { flexDirection: "row", gap: spacing.sm },
  summaryCard: { flex: 1, gap: 4, padding: spacing.md },
  summaryAmount: { ...typography.title },
  splitShare: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: spacing.sm,
  },
  settingRow: {
    minHeight: 61,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderSubtle,
    paddingVertical: spacing.sm,
  },
  toggle: {
    width: 38,
    height: 22,
    borderRadius: 12,
    backgroundColor: colors.disabled,
    padding: 3,
    justifyContent: "center",
  },
  toggleOn: { backgroundColor: colors.primary },
  toggleKnob: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.textMuted,
  },
  toggleKnobOn: { alignSelf: "flex-end", backgroundColor: colors.onPrimary },
  premiumHero: {
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  crown: {
    width: 70,
    height: 70,
    alignItems: "center",
    justifyContent: "center",
  },
  premiumTitle: { color: colors.text, ...typography.title, fontSize: 23 },
  benefit: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  permissionHero: {
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.lg,
  },
  bellCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primarySoft,
  },
  profileHeader: { alignItems: "center", gap: 3, paddingVertical: spacing.sm },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  avatarText: {
    color: colors.onPrimary,
    fontFamily: fontFamily.semiBold,
    fontSize: 22,
  },
  profileName: { color: colors.text, ...typography.heading },
  threeCols: { flexDirection: "row", gap: spacing.xs },
  stat: { flex: 1, alignItems: "center", gap: 2, padding: spacing.sm },
  statValue: { color: colors.text, ...typography.heading },
});
