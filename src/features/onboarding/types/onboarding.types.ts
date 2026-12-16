import type { LucideIcon } from "lucide-react-native";

export type OnboardingArtKind = "analytics" | "expense" | "goal";

export interface OnboardingSlideItem {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  art: OnboardingArtKind;
}
