export type SplitMode = "equal" | "custom" | "percentage";
export type SplitDirection = "receive" | "pay";

export interface BackendSplitShare {
  _id: string;
  sharedExpenseId: string;
  participantName: string;
  amount: number;
  direction: SplitDirection;
  settled: boolean;
  settledAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface BackendSharedExpense {
  _id: string;
  userId: string;
  title: string;
  totalAmount: number;
  splitMode: SplitMode;
  expenseDate: string;
  deletedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  shares: BackendSplitShare[];
  isFullySettled: boolean;
}

export interface SplitsSummary {
  receiveTotal: number;
  payableTotal: number;
  netBalance: number;
  unsettledCount: number;
}

export interface SplitsPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface ListSplitsResponse {
  items: BackendSharedExpense[];
  summary: SplitsSummary;
  pagination: SplitsPagination;
}

export interface SplitSharePayload {
  participantName: string;
  amount?: number;
  percentage?: number;
  direction?: SplitDirection;
  settled?: boolean;
}

export interface CreateSplitPayload {
  title: string;
  totalAmount: number;
  splitMode?: SplitMode;
  expenseDate?: string;
  shares: SplitSharePayload[];
}

export interface UpdateSplitPayload {
  title?: string;
  totalAmount?: number;
  splitMode?: SplitMode;
  expenseDate?: string;
  shares?: SplitSharePayload[];
}

export interface SettleSplitSharePayload {
  settled?: boolean;
  amount?: number;
  accountId?: string | null;
  settledAt?: string;
  note?: string;
  idempotencyKey?: string;
}

// ============================================================================
// Split Groups, Expenses & Settlements
// ============================================================================

export type SplitGroupStatus = "active" | "archived";
export type GroupSplitMethod = "equal" | "exact" | "percentage" | "shares";
export type SplitSettlementStatus =
  | "pending"
  | "confirmed"
  | "rejected"
  | "cancelled";

export interface BackendSplitGroup {
  _id: string;
  name: string;
  description?: string;
  createdBy: string;
  currency: string;
  status: SplitGroupStatus;
  archivedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  participantCount?: number;
  totalExpensesPaise?: number;
  totalExpenses?: number;
  myNetBalancePaise?: number;
  myNetBalance?: number;
}

export interface GroupParticipantBalance {
  userId: string;
  displayName: string;
  role: "admin" | "member";
  status: "active" | "left" | "removed";
  paidPaise: number;
  paid: number;
  owedPaise: number;
  owed: number;
  settlementsPaidPaise: number;
  settlementsPaid: number;
  settlementsReceivedPaise: number;
  settlementsReceived: number;
  netBalancePaise: number;
  netBalance: number;
  receivablePaise: number;
  receivable: number;
  payablePaise: number;
  payable: number;
}

export interface GroupLedgerBalances {
  groupId?: string;
  currency?: string;
  totalGroupExpensesPaise: number;
  totalGroupExpenses: number;
  expenseCount: number;
  totalConfirmedSettlementsPaise: number;
  totalConfirmedSettlements: number;
  totalPendingSettlementsPaise: number;
  totalPendingSettlements: number;
  totalReceivablePaise: number;
  totalReceivable: number;
  totalPayablePaise: number;
  totalPayable: number;
  participantBalances: GroupParticipantBalance[];
}

export interface SplitExpenseAllocation {
  userId: string;
  amount: number;
  amountPaise: number;
  percentage?: number;
  shares?: number;
}

export interface BackendGroupExpense {
  _id: string;
  groupId: string;
  createdBy: string;
  paidByUserId: string;
  description: string;
  amount: number;
  amountPaise: number;
  currency: string;
  splitMethod: GroupSplitMethod;
  expenseDate: string;
  notes?: string;
  attachmentId?: string | null;
  allocations: SplitExpenseAllocation[];
  status: "active" | "voided";
  voidedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BackendGroupSettlement {
  _id: string;
  groupId: string;
  fromUserId: string;
  toUserId: string;
  createdBy: string;
  amount: number;
  amountPaise: number;
  currency: string;
  status: SplitSettlementStatus;
  note?: string;
  rejectionReason?: string;
  confirmedAt?: string | null;
  rejectedAt?: string | null;
  cancelledAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SuggestedSettlement {
  fromUserId: string;
  fromDisplayName: string;
  toUserId: string;
  toDisplayName: string;
  amountPaise: number;
  amount: number;
  currency: string;
}

export interface BackendSplitActivity {
  _id: string;
  groupId: string;
  actorUserId: string;
  action: string;
  summary: string;
  targetId?: string | null;
  createdAt: string;
}

export interface GroupPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface CreateGroupPayload {
  name: string;
  description?: string;
  currency?: string;
  participantUserIds?: string[];
}

export interface UpdateGroupPayload {
  name?: string;
  description?: string;
  status?: SplitGroupStatus;
}

export interface GroupExpenseAllocationPayload {
  userId: string;
  amount?: number;
  percentage?: number;
  shares?: number;
}

export interface CreateGroupExpensePayload {
  description: string;
  amount: number;
  currency?: string;
  paidByUserId?: string;
  splitMethod?: GroupSplitMethod;
  expenseDate?: string;
  notes?: string;
  attachmentId?: string | null;
  allocations: GroupExpenseAllocationPayload[];
  idempotencyKey?: string;
}

export interface UpdateGroupExpensePayload {
  description?: string;
  amount?: number;
  paidByUserId?: string;
  splitMethod?: GroupSplitMethod;
  expenseDate?: string;
  notes?: string;
  allocations?: GroupExpenseAllocationPayload[];
}

export interface CreateGroupSettlementPayload {
  fromUserId?: string;
  toUserId: string;
  amount: number;
  note?: string;
  idempotencyKey?: string;
}

export interface GroupReportResponse {
  groupId: string;
  currency: string;
  month: string | null;
  periodSummary: {
    totalExpensesPaise: number;
    totalExpenses: number;
    expenseCount: number;
  };
  monthlyBreakdown: {
    month: string;
    totalPaise: number;
    total: number;
    count: number;
  }[];
  participantSummary: GroupParticipantBalance[];
  pendingDues: {
    totalReceivablePaise: number;
    totalReceivable: number;
    totalPayablePaise: number;
    totalPayable: number;
    pendingSettlements: BackendGroupSettlement[];
  };
}
