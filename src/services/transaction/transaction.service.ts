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
  "investment_sale",
  "loan_disbursement",
  "split_settlement_in",
  "refund",
]);

export const LEDGER_LABELS: Record<string, string> = {
  income: "Income",
  expense: "Expense",
  transfer: "Transfer",
  opening_balance: "Opening Balance",
  liability_payment: "Liability Payment",
  goal_transfer_in: "Goal Transfer (In)",
  goal_transfer_out: "Goal Transfer (Out)",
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
  adjustment: "Balance Adjustment",
};

const PROTECTED_SYSTEM_LEDGER_TYPES = new Set([
  "opening_balance",
  "adjustment",
  "reversal",
  "goal_transfer_in",
  "goal_transfer_out",
  "goal_allocation",
  "goal_release",
  "liability_payment",
  "investment_purchase",
  "investment_sale",
  "loan_disbursement",
  "loan_principal",
  "loan_interest",
  "split_settlement_out",
  "split_settlement_in",
]);

export function isSystemLedgerTransaction(tx: {
  ledgerType?: string;
  note?: string;
}): boolean {
  if (tx.ledgerType && PROTECTED_SYSTEM_LEDGER_TYPES.has(tx.ledgerType)) {
    return true;
  }
  if (
    tx.note?.startsWith("Goal allocation") ||
    tx.note?.startsWith("Marked paid in Finora")
  ) {
    return true;
  }
  return false;
}

export function getLedgerTransactionLabel(type: string): string {
  if (LEDGER_LABELS[type]) return LEDGER_LABELS[type];
  if (!type) return "Other";
  return type
    .split(/[_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function classifyLedgerTransaction(tx: {
  type: string;
  amount: number;
  fromAccountId?: unknown;
  toAccountId?: unknown;
}): {
  uiType: "income" | "expense" | "transfer";
  isNeutral: boolean;
  isAggregateIncome: boolean;
  isAggregateExpense: boolean;
  signedAmount: number;
} {
  const isOutflow = LEDGER_OUTFLOW_TYPES.has(tx.type);
  const isInflow = LEDGER_INFLOW_TYPES.has(tx.type);

  if (isOutflow) {
    return {
      uiType: "expense",
      isNeutral: false,
      isAggregateIncome: false,
      isAggregateExpense: tx.type === "expense" || tx.type === "loan_interest",
      signedAmount: -Math.abs(tx.amount),
    };
  }

  if (isInflow) {
    return {
      uiType: "income",
      isNeutral: false,
      isAggregateIncome: tx.type === "income",
      isAggregateExpense: false,
      signedAmount: Math.abs(tx.amount),
    };
  }

  const isNegativeAdjustment =
    (tx.type === "adjustment" || tx.type === "reversal") &&
    Boolean(tx.fromAccountId) &&
    !tx.toAccountId;

  return {
    uiType: "transfer",
    isNeutral: true,
    isAggregateIncome: false,
    isAggregateExpense: false,
    signedAmount: isNegativeAdjustment
      ? -Math.abs(tx.amount)
      : Math.abs(tx.amount),
  };
}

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
    categoryObj?.name || getLedgerTransactionLabel(tx.type);

  const classified = classifyLedgerTransaction({
    type: tx.type,
    amount: tx.amount,
    fromAccountId: (tx as { fromAccountId?: unknown }).fromAccountId,
    toAccountId: tx.toAccountId,
  });

  return {
    id: tx._id,
    name: tx.name,
    category: categoryName,
    categoryId: categoryObj?._id ?? (typeof tx.categoryId === "string" ? tx.categoryId : undefined),
    date: tx.occurredAt,
    amount: classified.signedAmount,
    type: classified.uiType,
    ledgerType: tx.type,
    icon: categoryObj?.icon || categoryName,
    note: tx.note ?? undefined,
    account: accountObj?.name,
    accountId: accountIdStr,
    toAccount: toAccountObj?.name,
    toAccountId: toAccountIdStr,
    paymentMethod: tx.paymentMethod ?? undefined,
    currency: tx.currency,
    relatedEntityType: tx.relatedEntityType ?? null,
    relatedEntityId: tx.relatedEntityId ?? null,
    billId:
      (tx as { billId?: string | null }).billId ??
      (tx.relatedEntityType === "bill" ? tx.relatedEntityId ?? null : null),
  };
}

export async function resolveOrCreateCategoryId(
  categoryName: string,
  kind: "expense" | "income" | "transfer",
  existingCategories: BackendCategoryRef[],
): Promise<{ categoryId: string; created?: BackendCategoryRef }> {
  const normalized = categoryName.trim().toLowerCase();
  const match = existingCategories.find(
    (c) =>
      c.name.trim().toLowerCase() === normalized &&
      (kind === "transfer" || c.kind === kind || c.kind === "all"),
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
