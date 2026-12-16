import { Gauge, Mic, ScanLine, TrendingUp, Wallet } from "lucide-react-native";
import type { PremiumFeature } from "./catalog.types";

export const SECONDARY_PREMIUM_FEATURES: readonly PremiumFeature[] = [
  {
    id: "cash-flow-forecast",
    name: "Cash Flow Forecast",
    description:
      "Estimate the current month-end balance from your saved money activity.",
    capabilities:
      "Includes account balances, upcoming bills, and projected spending for the remaining days.",
    benefit:
      "See how current bills and spending pace may affect the month-end balance.",
    howItWorks:
      "Subtracts upcoming bills and an estimate based on this month’s average daily expense from current balances.",
    route: "/screens/cash-flow-forecast",
    requiresPremium: true,
    availability: "available",
    icon: TrendingUp,
    planHubInfo: "Estimate month end",
  },
  {
    id: "money-health",
    name: "Money Health",
    description:
      "See a local snapshot of savings, budget control, tracked bills, and emergency-goal progress.",
    capabilities:
      "Shows the metrics available from your records and a score when enough score inputs exist.",
    benefit:
      "Understand which tracked areas contribute to the current money snapshot.",
    howItWorks:
      "A simple on-device estimate, not financial advice. Bills are displayed as a metric but do not contribute to the score.",
    route: "/screens/money-health",
    requiresPremium: true,
    availability: "available",
    icon: Gauge,
    planHubInfo: "Local estimate",
  },
  {
    id: "receipt-capture",
    name: "Receipt Capture",
    description:
      "Capture a receipt photo and enter its expense details yourself.",
    capabilities:
      "Uses the camera, lets you review or retake a photo, and saves manually entered details with the local receipt URI.",
    benefit: "Keep a receipt image with its expense for later reference.",
    howItWorks:
      "Camera capture is implemented, but automatic OCR and detail extraction are not configured.",
    route: "/screens/receipt-scanner",
    requiresPremium: true,
    availability: "available",
    icon: ScanLine,
    planHubInfo: "Capture receipt details",
  },
  {
    id: "voice-expense",
    name: "Voice Expense",
    description:
      "Open the voice expense feature and use manual expense entry where available.",
    capabilities:
      "Provides access to the existing Voice Expense screen and its available manual-entry fallback. Speech recognition and audio recording are not connected.",
    benefit: "Access the expense-entry workflow from the Fino AI feature hub.",
    howItWorks:
      "Voice recognition is not implemented. Users can use Quick Add for manual transaction entry.",
    route: "/screens/voice-expense",
    requiresPremium: true,
    availability: "available",
    icon: Mic,
    planHubInfo: "Manual entry fallback",
  },
  {
    id: "bank-sms-import",
    name: "Bank SMS Import",
    description: "Open the Bank SMS Import feature information screen.",
    capabilities:
      "Provides access to the existing screen. SMS permissions, message reading, and automatic transaction importing are not implemented.",
    benefit:
      "Access the bank SMS import feature when integration becomes available.",
    howItWorks:
      "No SMS integration or permission is enabled. No messages have been accessed. Transactions must currently be entered manually.",
    route: "/screens/bank-sms-import",
    requiresPremium: true,
    availability: "available",
    icon: Wallet,
    planHubInfo: "Integration not connected",
  },
];
