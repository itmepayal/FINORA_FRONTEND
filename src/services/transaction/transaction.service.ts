import { createCategoryApi } from "./transaction.api";
import type {
  BackendAccountRef,
  BackendCategoryRef,
  BackendTransaction,
  HydratedTransaction,
} from "./transaction.types";

const LEDGER_OUTFLOW_TYPES = new Set([
  "expense",
  "liability_payment",
  "investment_purchase",
  "loan_principal",
  "loan_interest",
  "split_settlement_out",
]);

const LEDGER_INFLOW_TYPES = new Set([
  "income",
  "opening_balance",
  "investment_sale",
  "loan_disbursement",
  "split_settlement_in",
  "refund",
]);

const LEDGER_LABELS: Record<string, string> = {
  income: "Income",
  expense: "Expense",
  transfer: "Transfer",
  opening_balance: "Opening Balance",
  liability_payment: "Liability Payment",
  goal_allocation: "Goal Allocation",
  goal_release: "Goal Release",
  investment_purchase: "Investment Purchase",
  investment_sale: "Investment Sale",
  loan_disbursement: "Loan Disbursement",
  loan_principal: "Loan Principal",
  loan_interest: "Loan Interest",
  split_settlement_out: "Split Settlement",
  split_settlement_in: "Split Received",
  refund: "Refund",
  reversal: "Reversal",
  adjustment: "Adjustment",
};

export function mapBackendTransactionToUi(
  tx: BackendTransaction,
  categoriesById?: Map<string, BackendCategoryRef>,
  accountsById?: Map<string, BackendAccountRef>,
): HydratedTransaction {
  const categoryObj = typeof tx.categoryId === "object" && tx.categoryId !== null
    ? tx.categoryId
    : categoriesById?.get(String(tx.categoryId));

  const accountIdStr =
    typeof tx.accountId === "object" && tx.accountId !== null
      ? tx.accountId._id
      : tx.accountId ?? null;
  const accountObj =
    typeof tx.accountId === "object" && tx.accountId !== null
      ? tx.accountId
      : accountIdStr
        ? accountsById?.get(accountIdStr)
        : undefined;

  const toAccountIdStr =
    typeof tx.toAccountId === "object" && tx.toAccountId !== null
      ? tx.toAccountId._id
      : tx.toAccountId ?? null;
  const toAccountObj =
    typeof tx.toAccountId === "object" && tx.toAccountId !== null
      ? tx.toAccountId
      : toAccountIdStr
        ? accountsById?.get(toAccountIdStr)
        : undefined;

  const categoryName =
    categoryObj?.name || LEDGER_LABELS[tx.type] || "Other";

  const isOutflow = LEDGER_OUTFLOW_TYPES.has(tx.type);
  const isInflow = LEDGER_INFLOW_TYPES.has(tx.type);
  const uiType = isOutflow ? "expense" : isInflow ? "income" : "transfer";

  const signedAmount = isOutflow
    ? -Math.abs(tx.amount)
    : Math.abs(tx.amount);

  return {
    id: tx._id,
    name: tx.name,
    category: categoryName,
    categoryId: categoryObj?._id ?? (typeof tx.categoryId === "string" ? tx.categoryId : undefined),
    date: tx.occurredAt,
    amount: signedAmount,
    type: uiType,
    icon: categoryObj?.icon || categoryName,
    note: tx.note ?? undefined,
    account: accountObj?.name,
    accountId: accountIdStr,
    toAccount: toAccountObj?.name,
    toAccountId: toAccountIdStr,
    paymentMethod: tx.paymentMethod ?? undefined,
    currency: tx.currency,
  };
}

export async function resolveOrCreateCategoryId(
  categoryName: string,
  kind: "expense" | "income" | "transfer",
  existingCategories: BackendCategoryRef[],
): Promise<{ categoryId: string; created?: BackendCategoryRef }> {
  const normalized = categoryName.trim().toLowerCase();
  const match = existingCategories.find(
    (c) => c.name.trim().toLowerCase() === normalized,
  );
  if (match) {
    return { categoryId: match._id };
  }

  const created = await createCategoryApi({
    name: categoryName.trim(),
    kind,
  });
  return { categoryId: created._id, created };
}
