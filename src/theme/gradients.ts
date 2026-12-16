export const gradients = {
  screenBg: ["#0D2219", "#08130F", "#050D0A"],
  screen: ["#0D2219", "#08130F", "#050D0A"],
  hero: ["#145C3F", "#0E3526"],
  primary: ["#35F0A0", "#14C77A"],
  button: ["#35F0A0", "#14C77A"],
  balanceCard: ["#145C3F", "#0E3526"],
  wealthCard: ["#145C3F", "#0E3526"],
  card: ["#132A20", "#0E1D17"],
  chartFill: ["rgba(31,224,143,0.30)", "rgba(31,224,143,0)"],
  premium: ["#FFD77A", "#FFB52E"],
  danger: ["#3A1A18", "#24110F"],
  progress: ["#35F0A0", "#14C77A"],
  onboarding: ["#10211A", "#06130F", "#06130F"],
} as const;

/** Direction metadata stays alongside gradient stops so components share one source. */
export const gradientDirections = {
  screenBg: { start: { x: 0, y: 0 }, end: { x: 0, y: 1 } },
  screen: { start: { x: 0, y: 0 }, end: { x: 0, y: 1 } },
  hero: { start: { x: 0, y: 0 }, end: { x: 1, y: 1 } },
  primary: { start: { x: 0, y: 0.5 }, end: { x: 1, y: 0.5 } },
  button: { start: { x: 0, y: 0.5 }, end: { x: 1, y: 0.5 } },
  card: { start: { x: 0, y: 0 }, end: { x: 1, y: 1 } },
  chartFill: { start: { x: 0, y: 0 }, end: { x: 0, y: 1 } },
  premium: { start: { x: 0, y: 0.5 }, end: { x: 1, y: 0.5 } },
  danger: { start: { x: 0, y: 0 }, end: { x: 1, y: 1 } },
} as const;
