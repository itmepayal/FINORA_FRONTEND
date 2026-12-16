/** Text used wherever a financial amount is hidden by the user's privacy setting. */
export const HIDDEN_FINANCIAL_AMOUNT = "••••••";

/** Keep raw amounts available to calculations while returning privacy-safe display text. */
export function formatFinancialAmount(
  amount: number,
  hidden: boolean,
  formatter: (value: number) => string,
): string {
  return hidden ? HIDDEN_FINANCIAL_AMOUNT : formatter(amount);
}
