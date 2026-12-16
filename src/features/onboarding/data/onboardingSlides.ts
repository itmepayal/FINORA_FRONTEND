import { ChartNoAxesCombined, ReceiptText, Target } from "lucide-react-native";
import type { OnboardingSlideItem } from "../types/onboarding.types";

export const ONBOARDING_SLIDES: readonly OnboardingSlideItem[] = [
  {
    id: "control",
    title: "Full control over your money",
    description:
      "Track daily expenses, set calm monthly budgets, and stay ahead of your goals.",
    icon: ChartNoAxesCombined,
    art: "analytics",
  },
  {
    id: "tracking",
    title: "Every rupee accounted for",
    description:
      "Monitor income, expenses, and recurring bills in one organized place.",
    icon: ReceiptText,
    art: "expense",
  },
  {
    id: "goals",
    title: "Build habits that grow wealth",
    description:
      "Plan savings targets, review spending insights, and keep your data private on-device.",
    icon: Target,
    art: "goal",
  },
];
