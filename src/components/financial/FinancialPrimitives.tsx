import {
  StyleSheet,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react-native";
import { SairaText as Text } from "../SairaText";
import { formatCurrency } from "../../store/transactions";
import { formatFinancialAmount } from "../../utils/financial-display";
import { colors, radius, spacing, typography } from "../../theme";

export type FinancialTone = "neutral" | "income" | "expense" | "transfer";

export interface CurrencyTextProps {
  amount: number;
  hidden?: boolean;
  tone?: FinancialTone;
  showSign?: boolean;
  size?: "large" | "medium" | "small";
  style?: StyleProp<TextStyle>;
}

export function CurrencyText({
  amount,
  hidden = false,
  tone = "neutral",
  showSign = false,
  size = "medium",
  style,
}: CurrencyTextProps) {
  const formatted = formatFinancialAmount(
    Math.abs(amount),
    hidden,
    formatCurrency,
  );
  const sign =
    hidden || amount === 0
      ? ""
      : showSign || tone === "income" || tone === "expense"
        ? tone === "expense" || amount < 0
          ? "−"
          : tone === "income" || amount > 0
            ? "+"
            : ""
        : amount < 0
          ? "−"
          : "";

  const color =
    tone === "income"
      ? colors.income
      : tone === "expense"
        ? colors.expense
        : tone === "transfer"
          ? colors.info
          : colors.text;

  const sizeStyle =
    size === "large"
      ? typography.numericLarge
      : size === "small"
        ? typography.numericSmall
        : typography.numeric;

  return (
    <Text
      numberOfLines={1}
      adjustsFontSizeToFit
      style={[sizeStyle, { color }, style]}
    >
      {sign}
      {formatted}
    </Text>
  );
}

export const AmountDisplay = CurrencyText;

export interface PercentageChangeProps {
  value: number;
  suffix?: string;
  invert?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Displays a percentage delta using both directional icon and semantic color. */
export function PercentageChange({
  value,
  suffix = "",
  invert = false,
  style,
}: PercentageChangeProps) {
  const positive = value > 0;
  const negative = value < 0;
  const isGood = invert ? negative : positive;
  const isBad = invert ? positive : negative;
  const color = isGood
    ? colors.income
    : isBad
      ? colors.expense
      : colors.textMuted;
  const Icon = positive ? ArrowUpRight : negative ? ArrowDownRight : Minus;
  const label = `${positive ? "+" : ""}${value.toFixed(1)}%${suffix ? ` ${suffix}` : ""}`;

  return (
    <View style={[styles.changeBadge, style]}>
      <Icon size={14} color={color} />
      <Text style={[styles.changeText, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  changeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xxs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: radius.pill,
    backgroundColor: colors.cardElevated,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    alignSelf: "flex-start",
  },
  changeText: {
    ...typography.numericSmall,
  },
});
