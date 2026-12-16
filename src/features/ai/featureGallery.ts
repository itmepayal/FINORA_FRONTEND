import {
  CalendarDays,
  Plus,
  type LucideIcon,
} from "lucide-react-native";
import { PREMIUM_FEATURES } from "../premium/catalog";

export type AiGalleryEntry = {
  id: string;
  title: string;
  description: string;
  category: string;
  route: string;
  icon: LucideIcon;
  requiresPremium: boolean;
  unavailable: boolean;
};

const categoryById: Record<string, string> = {
  "finance-assistant": "Assistant",
  "monthly-summary": "Insights",
  "budget-alert": "Budgeting",
  "voice-expense": "Voice",
  "smart-budget": "Budgeting",
  "goal-planner": "Goals",
  "unusual-spending": "Spending",
  "cash-flow-forecast": "Forecasting",
  "money-health": "Financial health",
  "receipt-capture": "Receipts",
  "bank-sms-import": "Imports",
};

const unavailableFeatureIds = new Set(["voice-expense", "bank-sms-import"]);

const catalogEntries: AiGalleryEntry[] = PREMIUM_FEATURES.map((feature) => {
  const unavailable = unavailableFeatureIds.has(feature.id);
  return {
    id: feature.id,
    title: feature.name,
    description: feature.description,
    category: categoryById[feature.id] ?? "Unavailable",
    route: feature.route,
    icon: feature.icon,
    requiresPremium: feature.requiresPremium && !unavailable,
    unavailable,
  };
});

export const AI_FEATURE_GALLERY: readonly AiGalleryEntry[] = [
  ...catalogEntries,
  {
    id: "quick-add",
    title: "Quick Add / Expense Entry",
    description: "Record an expense, income or transfer with the existing form.",
    category: "Expense entry",
    route: "/screens/quick-add",
    icon: Plus,
    requiresPremium: false,
    unavailable: false,
  },
  {
    id: "recurring-payments",
    title: "Recurring Payments",
    description: "Review and manage locally saved bills and payment reminders.",
    category: "Bills",
    route: "/screens/recurring-payments",
    icon: CalendarDays,
    requiresPremium: false,
    unavailable: false,
  },
];
