export interface WealthRecord {
  _id: string;
  userId: string;
  accountId?: string | null;
  name: string;
  assetType: string;
  value: number;
  currentValuePaise?: number;
  costBasisPaise?: number;
  realizedGainPaise?: number;
  quantity?: number;
  currency?: string;
  status?: "active" | "sold" | "disposed";
  valuedAt: string;
  purchasedAt?: string | null;
  soldAt?: string | null;
  disposedAt?: string | null;
  deletedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type LiabilityKind = "credit_card" | "loan";

export interface WealthLiability {
  _id: string;
  userId: string;
  type: LiabilityKind;
  name: string;
  liabilityType: string;
  outstandingPaise: number;
  balance: number;
  currency?: string;
  minDuePaise?: number | null;
  minDue?: number | null;
  emi?: number | null;
  interestRatePct?: number | null;
  termMonths?: number | null;
  lender?: string | null;
  dueDate?: string | null;
  disbursedAt?: string | null;
  linkedAccountId?: string | null;
  deletedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WealthSummaryTotals {
  cashPaise: number;
  cash: number;
  investmentsPaise: number;
  investments: number;
  assetsPaise: number;
  assets: number;
  goalsSavedPaise: number;
  goalsSaved: number;
  totalAssetsPaise: number;
  totalAssets: number;
  liabilitiesPaise: number;
  liabilities: number;
  netWorthPaise: number;
  netWorth: number;
}

export interface WealthAllocation {
  cashPct: number;
  investmentsPct: number;
  assetsPct: number;
  goalsPct: number;
}

export interface WealthSummaryResponse {
  totals: WealthSummaryTotals;
  allocation: WealthAllocation;
  investments: WealthRecord[];
  assets: WealthRecord[];
  liabilities: WealthLiability[];
}

export interface WealthItemPayload {
  name: string;
  assetType: string;
  value: number;
  valuedAt?: string;
  accountId?: string | null;
  currency?: string;
  quantity?: number;
  costBasis?: number;
  purchasedAt?: string;
  idempotencyKey?: string;
}

export interface CreateLiabilityPayload {
  type?: LiabilityKind;
  name: string;
  liabilityType: string;
  balance: number;
  currency?: string;
  emi?: number;
  minDue?: number;
  interestRatePct?: number;
  termMonths?: number;
  lender?: string;
  dueDate?: string;
  disbursedAt?: string;
  linkedAccountId?: string;
  disburseToAccountId?: string | null;
  idempotencyKey?: string;
}

export interface UpdateLiabilityPayload {
  type?: LiabilityKind;
  name?: string;
  liabilityType?: string;
  balance?: number;
  emi?: number | null;
  minDue?: number | null;
  dueDate?: string | null;
  linkedAccountId?: string | null;
}

export interface SellInvestmentPayload {
  accountId: string;
  proceeds: number;
  quantity?: number;
  soldAt?: string;
  note?: string;
  idempotencyKey?: string;
}

export interface DisposeAssetPayload {
  accountId?: string | null;
  proceeds?: number;
  disposedAt?: string;
  note?: string;
  idempotencyKey?: string;
}

export interface RepayLiabilityPayload {
  accountId: string;
  principal?: number;
  interest?: number;
  fee?: number;
  paidAt?: string;
  note?: string;
  idempotencyKey?: string;
}
