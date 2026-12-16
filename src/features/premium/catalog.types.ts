import type { LucideIcon } from "lucide-react-native";

export type PremiumFeatureId =
  | "finance-assistant"
  | "monthly-summary"
  | "budget-alert"
  | "smart-budget"
  | "goal-planner"
  | "unusual-spending"
  | "cash-flow-forecast"
  | "money-health"
  | "receipt-capture"
  | "voice-expense"
  | "bank-sms-import";

export type FeatureAvailability = "available" | "unavailable";

export type PremiumFeature = {
  id: PremiumFeatureId;
  name: string;
  description: string;
  capabilities: string;
  benefit: string;
  howItWorks: string;
  route: string;
  requiresPremium: true;
  availability: "available";
  icon: LucideIcon;
  planHubInfo: string;
};
