export const fontFamily = {
  regular: "Saira-Regular",
  medium: "Saira-Medium",
  semiBold: "Saira-SemiBold",
  bold: "Saira-Bold",
} as const;

const face = (family: string, fontSize: number, lineHeight: number) => ({
  fontFamily: family,
  fontSize,
  lineHeight,
});

const numericFace = (family: string, fontSize: number, lineHeight: number) => ({
  fontFamily: family,
  fontSize,
  lineHeight,
  fontVariant: ["tabular-nums"] as ("tabular-nums")[],
});

export const typography = {
  display: face(fontFamily.bold, 32, 40),
  heading1: face(fontFamily.bold, 30, 38),
  heading2: face(fontFamily.bold, 26, 34),
  heading3: face(fontFamily.semiBold, 22, 30),
  heading4: face(fontFamily.semiBold, 19, 26),
  heading5: face(fontFamily.semiBold, 17, 24),
  heading6: face(fontFamily.semiBold, 15, 22),
  subtitle: face(fontFamily.regular, 14, 21),
  bodyLarge: face(fontFamily.regular, 16, 24),
  bodyMedium: face(fontFamily.regular, 14, 21),
  bodySmall: face(fontFamily.regular, 12, 18),
  label: face(fontFamily.medium, 13, 18),
  caption: face(fontFamily.regular, 12, 17),
  button: face(fontFamily.semiBold, 15, 20),
  input: face(fontFamily.regular, 15, 22),
  chip: face(fontFamily.medium, 12, 17),
  summary: face(fontFamily.semiBold, 19, 26),
  summaryEmphasis: face(fontFamily.bold, 19, 26),
  numericLarge: numericFace(fontFamily.bold, 28, 36),
  numeric: numericFace(fontFamily.semiBold, 16, 23),
  numericSmall: numericFace(fontFamily.medium, 13, 18),

  // Compatibility names used throughout existing screens.
  amount: face(fontFamily.bold, 28, 36),
  title: face(fontFamily.bold, 22, 30),
  heading: face(fontFamily.semiBold, 16, 23),
  body: face(fontFamily.regular, 14, 21),
  small: face(fontFamily.regular, 10, 15),
} as const;
