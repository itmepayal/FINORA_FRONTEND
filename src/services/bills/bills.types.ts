export type BillStatus = "upcoming" | "paid";
export type BillRecurrence = "monthly" | "weekly" | "yearly" | "once";

export interface BackendBill {
  _id: string;
  userId: string;
  accountId: string | null;
  paidTransactionId: string | null;
  name: string;
  amount: number;
  amountPaise: number;
  currency: string;
  dueDate: string;
  paidAt: string | null;
  status: BillStatus;
  isOverdue: boolean;
  daysUntilDue: number;
  isSubscription: boolean;
  recurrence: BillRecurrence;
  reminderDays: number;
  createdAt: string;
  updatedAt: string;
}

export interface BillPaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface BillsSummary {
  totalBills: number;
  upcomingCount: number;
  overdueCount: number;
  paidCount: number;
  totalUpcomingAmount: number;
  totalUpcomingPaise: number;
  totalPaidAmount: number;
  totalPaidPaise: number;
}

export interface ListBillsParams {
  page?: number;
  limit?: number;
  status?: BillStatus;
  recurrence?: BillRecurrence;
  isSubscription?: boolean;
  overdue?: boolean;
  search?: string;
  sortBy?: "dueDate" | "amount" | "createdAt";
  sortOrder?: "asc" | "desc";
}

export interface ListBillsResponse {
  items: BackendBill[];
  summary: BillsSummary;
  pagination: BillPaginationMeta;
}

export interface UpcomingOverdueBillsResponse {
  items: BackendBill[];
  totalAmount: number;
  totalPaise: number;
  count: number;
}

export interface BillHistoryResponse {
  items: BackendBill[];
  pagination: BillPaginationMeta;
}

export interface CreateBillPayload {
  name: string;
  amount: number;
  currency?: string;
  dueDate: string;
  recurrence?: BillRecurrence;
  isSubscription?: boolean;
  reminderDays?: number;
  accountId?: string | null;
}

export interface UpdateBillPayload {
  name?: string;
  amount?: number;
  dueDate?: string;
  recurrence?: BillRecurrence;
  isSubscription?: boolean;
  reminderDays?: number;
  accountId?: string | null;
}

export interface PayBillPayload {
  accountId?: string;
  paidAt?: string;
  note?: string;
  idempotencyKey?: string;
}

export interface PayBillResponse {
  bill: BackendBill;
  transaction: {
    _id: string;
    name: string;
    amount: number;
    amountPaise: number;
    type: "expense";
  };
  nextRecurringBill: BackendBill | null;
}
