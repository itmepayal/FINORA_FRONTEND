import { StyleSheet } from "react-native";
import { colors, fontFamily, sizes, spacing, typography } from "../../../theme";

export const authStyles = StyleSheet.create({
  content: { flexGrow: 1, justifyContent: "space-between", paddingBottom: spacing.md },
  topBar: { minHeight: sizes.touchTarget, justifyContent: "center", alignItems: "flex-start" },
  backButton: {
    minWidth: sizes.touchTarget,
    minHeight: sizes.touchTarget,
    alignItems: "flex-start",
    justifyContent: "center",
  },
  pressed: { opacity: 0.72 },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  brandWordmark: {
    color: colors.textSecondary,
    fontFamily: fontFamily.semiBold,
    fontSize: 17,
    lineHeight: 22,
    letterSpacing: 0.8,
  },
  headingBlock: { alignItems: "flex-start", gap: spacing.xs, marginBottom: spacing.xl },
  heading: { color: colors.text, ...typography.display, textAlign: "left" },
  subheading: { color: colors.textMuted, ...typography.body, textAlign: "left" },
  fields: { gap: spacing.lg },
  forgot: { marginTop: spacing.sm },
  cta: { marginTop: spacing.lg },
  footer: { marginTop: spacing.xl, color: colors.textMuted, textAlign: "center", ...typography.body },
  link: { color: colors.primary },
});
