import { colors } from "../theme";
import type { TransactionType } from "../store/transactions";

/** Shared amount colors for transactions; transfers retain the neutral info color. */
export function transactionAmountColor(type: TransactionType) {
  if (type === "expense") return colors.expense;
  if (type === "income") return colors.income;
  return colors.info;
}
