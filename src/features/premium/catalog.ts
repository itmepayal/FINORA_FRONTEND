import { Bell, ChartColumn, MessageCircle, SearchCheck, Target, Wallet } from "lucide-react-native";
import type { PremiumFeature } from "./catalog.types";
import { SECONDARY_PREMIUM_FEATURES } from "./catalogSecondary";

export type { FeatureAvailability, PremiumFeature, PremiumFeatureId } from "./catalog.types";

const PRIMARY_PREMIUM_FEATURES: readonly PremiumFeature[] = [
  {
    id: "finance-assistant",
    name: "Finance Assistant",
    description: "Ask questions about this month’s spending and budgets.",
    capabilities:
      "Answers supported questions about total spend, categories, budgets, savings, and bills. Shows a live Food-spend summary and offers shortcuts to Budget Planner and Bills.",
    benefit:
      "Check a supported money question without searching through transaction lists.",
    howItWorks:
      "Uses local keyword matching against saved transactions and budgets. It is not connected to a language model and only supports specific question patterns.",
    route: "/screens/finance-assistant",
    requiresPremium: true,
    availability: "available",
    icon: MessageCircle,
    planHubInfo: "Ask about saved money activity",
  },
  {
    id: "monthly-summary",
    name: "Monthly Summary",
    description:
      "Review the previous calendar month and compare it with the month before.",
    capabilities:
      "Shows total spend, category totals, and the month-over-month change when comparison data exists.",
    benefit: "Understand which categories contributed to recent spending.",
    howItWorks:
      "Totals and comparisons are calculated from expenses saved on this device.",
    route: "/screens/november-summary",
    requiresPremium: true,
    availability: "available",
    icon: ChartColumn,
    planHubInfo: "Review last month",
  },
  {
    id: "budget-alert",
    name: "Budget Alert",
    description:
      "Find monthly budgets projected to exceed their limit before month end.",
    capabilities:
      "Shows spend to date, remaining amount, a simple projection, and a remaining daily pace for the highest projected alert.",
    benefit:
      "Notice a budget that may need attention while the month is still in progress.",
    howItWorks:
      "Extends current average daily category spend across the remaining calendar days; it is a simple estimate.",
    route: "/screens/budget-alert",
    requiresPremium: true,
    availability: "available",
    icon: Bell,
    planHubInfo: "Check spending pace",
  },
  {
    id: "smart-budget",
    name: "Smart Budget",
    description:
      "Build suggested monthly limits from three complete months of expense history.",
    capabilities:
      "Shows average and suggested amount by category, and can add or update monthly budgets.",
    benefit: "Start a budget using your own recent spending history.",
    howItWorks:
      "Averages category expenses over the previous three complete months and rounds to the nearest ₹500. It requires records across all three months.",
    route: "/screens/smart-budget",
    requiresPremium: true,
    availability: "available",
    icon: Wallet,
    planHubInfo: "Use saved history",
  },
  {
    id: "goal-planner",
    name: "Goal Planner",
    description: "Estimate a monthly contribution for the first saved goal.",
    capabilities:
      "Choose 6, 10, or 12 months, see the resulting contribution, and save it to the goal.",
    benefit: "Turn a target and timeline into a clear monthly amount.",
    howItWorks:
      "Divides the remaining target by the selected months. Personalized AI saving tips are unavailable.",
    route: "/screens/goal-planner",
    requiresPremium: true,
    availability: "available",
    icon: Target,
    planHubInfo: "Plan a contribution",
  },
  {
    id: "unusual-spending",
    name: "Unusual Spending",
    description:
      "Review possible duplicate records and unusually large expenses within a category.",
    capabilities:
      "Confirm or dismiss a possible duplicate, dismiss a valid outlier, or open transaction details.",
    benefit: "Find records worth reviewing before you take action.",
    howItWorks:
      "Uses matching merchant, amount, and date for duplicates, and a median-based threshold for outliers. It is not a fraud detector.",
    route: "/screens/unusual-spending",
    requiresPremium: true,
    availability: "available",
    icon: SearchCheck,
    planHubInfo: "Check saved expenses",
  },
];

/** One catalog for Premium UI, entry points, and route guards. */
export const PREMIUM_FEATURES: readonly PremiumFeature[] = [
  ...PRIMARY_PREMIUM_FEATURES,
  ...SECONDARY_PREMIUM_FEATURES,
] as const;

export function getPremiumFeatureById(id?: string) {
  return PREMIUM_FEATURES.find((feature) => feature.id === id);
}

export function getPremiumFeatureByRoute(route?: string) {
  return PREMIUM_FEATURES.find((feature) => feature.route === route);
}
