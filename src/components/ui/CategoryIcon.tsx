import {
  ArrowDownLeft,
  ArrowLeftRight,
  BookOpen,
  CarFront,
  CircleHelp,
  CreditCard,
  HeartPulse,
  Plane,
  ShoppingBag,
  Utensils,
  Wallet,
  Zap,
} from "lucide-react-native";
import type { LucideIcon } from "lucide-react-native";
import { colors } from "../../theme";

const icons: Record<string, LucideIcon> = {
  food: Utensils,
  "food & drink": Utensils,
  transport: CarFront,
  shopping: ShoppingBag,
  bills: Zap,
  subscriptions: CreditCard,
  income: ArrowDownLeft,
  transfer: ArrowLeftRight,
  cash: Wallet,
  others: CircleHelp,
  health: HeartPulse,
  travel: Plane,
  study: BookOpen,
};

export function CategoryIcon({
  category,
  size = 18,
  color = colors.primary,
}: {
  category: string;
  size?: number;
  color?: string;
}) {
  const Icon = icons[category.trim().toLowerCase()] ?? CircleHelp;
  return <Icon size={size} color={color} strokeWidth={1.9} />;
}
