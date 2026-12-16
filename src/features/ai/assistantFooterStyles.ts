import { StyleSheet } from "react-native";
import { colors, fontFamily, radius, sizes, spacing, typography } from "../../theme";

export const footerStyles = StyleSheet.create({
  footer: {
    gap: spacing.sm,
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    backgroundColor: colors.card,
  },
  chips: { gap: spacing.sm },
  chip: { minHeight: 40, flexDirection: "row", alignItems: "center", gap: spacing.xs, paddingHorizontal: spacing.md, borderWidth: 1, borderColor: colors.borderSubtle, borderRadius: radius.pill, backgroundColor: colors.cardElevated },
  chipText: { color: colors.textSecondary, ...typography.bodySmall },
  actions: { flexDirection: "row", gap: spacing.sm },
  action: { minHeight: sizes.button, flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.xs, borderWidth: 1, borderColor: colors.borderSubtle, borderRadius: radius.md, backgroundColor: colors.cardElevated },
  actionIcon: { width: 30, height: 30, alignItems: "center", justifyContent: "center", borderRadius: radius.pill, backgroundColor: colors.primarySoft },
  actionText: { color: colors.text, ...typography.button, fontFamily: fontFamily.medium },
  pressed: { opacity: 0.72 },
  composer: { minHeight: sizes.header, flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: spacing.xs, borderWidth: 1, borderColor: colors.borderActive, borderRadius: radius.pill, backgroundColor: colors.cardElevated },
  input: { minWidth: 0, minHeight: 44, flex: 1, paddingHorizontal: spacing.md, paddingVertical: spacing.xs, color: colors.text, ...typography.input, fontFamily: fontFamily.regular },
  send: { width: sizes.touchTarget, height: sizes.touchTarget, alignItems: "center", justifyContent: "center", borderRadius: radius.pill, backgroundColor: colors.primary },
  sendDisabled: { opacity: 0.4 },
  disclaimer: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.xs },
  disclaimerText: { flexShrink: 1, color: colors.textMuted, ...typography.caption, textAlign: "center" },
});
