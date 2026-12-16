import { colors } from "./colors";
import { motion } from "./motion";
import { radius } from "./radius";
import { sizes } from "./sizes";
import { spacing } from "./spacing";

/** Semantic layout and component tokens derived from the core Finora theme scales. */
export const tokens = {
  layout: {
    screenPaddingHorizontal: spacing.screen,
    screenPaddingTop: spacing.md,
    screenPaddingBottom: spacing.xxxl,
    sectionGap: spacing.lg,
    cardPadding: spacing.lg,
    cardGap: spacing.md,
  },
  components: {
    buttonHeight: sizes.button,
    inputHeight: sizes.input,
    headerHeight: sizes.header,
    tabBarHeight: sizes.tabBar,
    touchTarget: sizes.touchTarget,
    listRowHeight: sizes.listRow,
  },
  icons: {
    xs: 14,
    sm: 18,
    md: sizes.icon,
    lg: 26,
    xl: 32,
  },
  borders: {
    hairline: 1,
    focus: 1.5,
    subtleColor: colors.borderSubtle,
    activeColor: colors.borderActive,
    errorColor: colors.expense,
  },
  radii: {
    card: radius.card,
    input: radius.input,
    button: radius.button,
    pill: radius.pill,
  },
  durations: {
    fast: motion.fast,
    standard: motion.standard,
    slow: motion.slow,
  },
} as const;

export type Tokens = typeof tokens;
