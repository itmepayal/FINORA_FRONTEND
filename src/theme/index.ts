import { colors } from "./colors";
import { gradients, gradientDirections } from "./gradients";
import { spacing } from "./spacing";
import { radius } from "./radius";
import { typography, fontFamily } from "./typography";
import { sizes } from "./sizes";
import { shadows } from "./shadows";
import { motion } from "./motion";
import { layers } from "./layers";
import { sairaFonts, registeredFontFamilies } from "./fonts";
import { tokens } from "./tokens";

export const theme = {
  colors,
  gradients,
  gradientDirections,
  spacing,
  radius,
  typography,
  fontFamily,
  sizes,
  shadows,
  motion,
  layers,
  tokens,
  fonts: sairaFonts,
  registeredFontFamilies,
} as const;

export {
  colors,
  gradients,
  gradientDirections,
  spacing,
  radius,
  typography,
  fontFamily,
  sizes,
  shadows,
  motion,
  layers,
  tokens,
  sairaFonts,
  registeredFontFamilies,
};

export type Theme = typeof theme;
