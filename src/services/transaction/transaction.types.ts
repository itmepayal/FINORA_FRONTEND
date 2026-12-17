import type {
  Transaction,
  TransactionType,
} from "../../store/transactions.types";

export interface BackendCategoryRef {
  _id: string;
  name: string;
  icon: string;
  kind: "expense" | "income" | "transfer" | "all";
  userId?: string | null;
}

export interface BackendAccountRef {
  _id: string;
  name: string;
  kind: "savings" | "wallet" | "cash";
  balance: number;
  currency: string;
  isPrimary: boolean;
  icon: string;
  isArchived?: boolean;
}

export type LedgerTransactionType =
  | "expense"
  | "income"
  | "transfer"
  | "opening_balance"
  | "liability_payment"
  | "goal_transfer_in"
  | "goal_transfer_out"
  | "goal_allocation"
  | "goal_release"
  | "investment_purchase"
  | "investment_sale"
  | "loan_disbursement"
  | "loan_principal"
  | "loan_interest"
  | "split_settlement_out"
  | "split_settlement_in"
  | "refund"
  | "reversal"
  | "adjustment";

export type LedgerTransactionStatus = "posted" | "pending" | "voided";

export interface BackendTransaction {
  _id: string;
  userId: string;
  accountId?: BackendAccountRef | string | null;
  toAccountId?: BackendAccountRef | string | null;
  categoryId: BackendCategoryRef | string;
  type: LedgerTransactionType;
  status?: LedgerTransactionStatus;
  amount: number;
  amountPaise?: number;
  currency: string;
  name: string;
  occurredAt: string;
  paymentMethod?: string | null;
  note?: string | null;
  relatedEntityType?: string | null;
  relatedEntityId?: string | null;
  idempotencyKey?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface TransactionPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface TransactionCategoryBreakdown {
  categoryId: string;
  name: string;
  icon: string;
  total: number;
  count: number;
}

export interface TransactionSummary {
  totalIncome: number;
  totalExpense: number;
  totalTransfer: number;
  netCashflow: number;
  transactionCount: number;
  expenseByCategory: TransactionCategoryBreakdown[];
}

export interface TransactionFilters {
  type?: TransactionType;
  categoryId?: string;
  accountId?: string;
  startDate?: string;
  endDate?: string;
  sortOrder?: "asc" | "desc";
}

export interface TransactionListQuery extends TransactionFilters {
  page?: number;
  limit?: number;
  search?: string;
}

export interface CreateTransactionPayload {
  accountId?: string | null;
  toAccountId?: string | null;
  categoryId: string;
  type: TransactionType;
  amount: number;
  currency?: string;
  name: string;
  occurredAt?: string;
  paymentMethod?: string | null;
  note?: string | null;
  idempotencyKey?: string;
}

export interface UpdateTransactionPayload {
  accountId?: string | null;
  toAccountId?: string | null;
  categoryId?: string;
  type?: TransactionType;
  amount?: number;
  currency?: string;
  name?: string;
  occurredAt?: string;
  paymentMethod?: string | null;
  note?: string | null;
}

export interface HydratedTransaction extends Transaction {
  categoryId?: string;
  accountId?: string | null;
  toAccountId?: string | null;
  currency?: string;
}
