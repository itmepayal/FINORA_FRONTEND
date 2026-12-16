export const colors = {
  onboarding: {
    background: "#08130F",
    card: "#10211A",
    primary: "#1FE08F",
    text: "#F2F7F4",
    muted: "#9DB5AA",
    border: "rgba(31,224,143,0.12)",
    surface: "#0B1B15",
  },
  // Main backgrounds
  background: "#08130F",
  backgroundDeep: "#08130F",
  backgroundElevated: "#0B1B15",
  surfaceSecondary: "#0B1B15",
  surfaceElevated: "#0B1B15",

  // Cards and surfaces
  card: "#10211A",
  cardNeutral: "#10211A",
  cardElevated: "#0B1B15",
  input: "#10211A",
  navBar: "#08130F",
  modal: "#0B1B15",
  bottomSheet: "#0B1B15",

  // Borders
  border: "rgba(31,224,143,0.12)",
  borderSubtle: "rgba(31,224,143,0.12)",
  divider: "rgba(31,224,143,0.12)",
  borderMuted: "rgba(157,181,170,0.14)",
  borderSoft: "rgba(157,181,170,0.16)",
  borderStrong: "rgba(157,181,170,0.18)",
  borderActive: "#1FE08F",
  dividerOnDark: "rgba(255,255,255,0.1)",

  // Finora brand
  primary: "#1FE08F",
  primaryLight: "#1FE08F",
  primaryBright: "#1FE08F",
  primaryDark: "#1FE08F",
  primarySoft: "#0B1B15",
  emeraldGlow: "rgba(31,224,143,0.08)",
  onPrimary: "#08130F",

  // Text
  text: "#F2F7F4",
  textPrimary: "#F2F7F4",
  textSecondary: "#9DB5AA",
  textMuted: "#9DB5AA",
  textDisabled: "#9DB5AA",
  iconPrimary: "#F2F7F4",
  iconSecondary: "#9DB5AA",

  // Financial states
  income: "#1FE08F",
  expense: "#FF7A70",
  expenseCard: "#3A1A18",
  danger: "#FF7A70",
  warning: "#FFC54D",
  warningSurface: "rgba(255,197,77,0.12)",
  warningBorder: "rgba(255,197,77,0.28)",
  success: "#1FE08F",
  info: "#9DB5AA",
  premium: "#FFD77A",

  // Transaction categories
  category: {
    food: "#FF7A70",
    transport: "#9DB5AA",
    shopping: "#FFC54D",
    bills: "#FFC54D",
    health: "#FF7A70",
    travel: "#9DB5AA",
    entertainment: "#1FE08F",
    other: "#9DB5AA",
  },

  // Interaction states
  overlay: "rgba(0,0,0,0.72)",
  sheetOverlay: "rgba(0,0,0,0.65)",
  modalOverlay: "rgba(0,0,0,0.78)",
  imageOverlay: "rgba(0,0,0,0.22)",
  navigationSurface: "rgba(16,33,26,0.96)",
  navigationActive: "rgba(31,224,143,0.11)",
  shadow: "#000000",
  disabled: "#10211A",
  disabledText: "#9DB5AA",

  // Skeleton
  skeleton: "#10211A",
  skeletonHighlight: "#1D382C",

  // Charts
  chart: ["#1FE08F", "#FFC54D", "#FF7A70", "#9DB5AA", "#F2F7F4"],
} as const;

export type Colors = typeof colors;
