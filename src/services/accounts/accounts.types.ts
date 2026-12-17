export type FinancialAccountKind = "savings" | "wallet" | "cash";

export type VerificationStatus = "unverified" | "pending" | "verified" | "failed";

export interface BackendAccount {
  _id: string;
  userId: string;
  name: string;
  kind: FinancialAccountKind;
  openingBalance?: number;
  balance: number;
  currency: string;
  isPrimary: boolean;
  icon: string;
  verificationStatus?: VerificationStatus;
  verificationMethod?: "aa" | "reverse_penny_drop" | "penny_drop" | "upi_vpa" | null;
  verifiedAt?: string | null;
  last4?: string | null;
  ifsc?: string | null;
  holderNameFromBank?: string | null;
  source?: "manual" | "aa_linked";
  activityCount?: number;
  version?: number;
  isArchived?: boolean;
  deletedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateAccountPayload {
  name: string;
  kind?: FinancialAccountKind;
  openingBalance?: number;
  balance?: number;
  currency?: string;
  isPrimary?: boolean;
  icon?: string;
}

export interface UpdateAccountPayload {
  name?: string;
  kind?: FinancialAccountKind;
  balance?: number;
  reason?: string;
  currency?: string;
  isPrimary?: boolean;
  icon?: string;
  isArchived?: boolean;
}

export interface TransferFundsPayload {
  fromAccountId: string;
  toAccountId: string;
  amount: number;
  occurredAt?: string;
  note?: string;
  idempotencyKey?: string;
}

export interface TransferFundsResponse {
  transaction: {
    _id: string;
    type: "transfer";
    amount: number;
    name: string;
    occurredAt: string;
  };
  fromAccount: BackendAccount;
  toAccount: BackendAccount;
}

export interface BackendLiability {
  _id: string;
  userId: string;
  type: "credit_card" | "loan";
  name: string;
  outstandingPaise: number;
  outstanding: number;
  dueDate?: string | null;
  minDuePaise?: number | null;
}

export interface AccountsSummaryResponse {
  accounts: BackendAccount[];
  liabilities: BackendLiability[];
  totalBalancePaise: number;
  totalBalance: number;
  totalOutstandingPaise: number;
  totalOutstanding: number;
  netWorthPaise: number;
  netWorth: number;
}
