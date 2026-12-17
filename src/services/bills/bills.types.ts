export const MAX_BILL_REMINDER_DAYS = 60;

export type BillStatus = "upcoming" | "paying" | "paid";
export type BillRecurrence =
  | "monthly"
  | "weekly"
  | "biweekly"
  | "quarterly"
  | "half_yearly"
  | "yearly"
  | "custom"
  | "once";
export type SubscriptionLifecycleStatus = "active" | "paused" | "cancelled";
export type BillPriority = "low" | "medium" | "high";

export interface BillPriceHistoryEntry {
  amount: number;
  amountPaise: number;
  changedAt: string;
}

export interface BackendBill {
  _id: string;
  userId: string;
  accountId: string | null;
  paidTransactionId: string | null;
  seriesId?: string | null;
  cycleDueDate?: string | null;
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
  subscriptionStatus?: SubscriptionLifecycleStatus | null;
  recurrence: BillRecurrence;
  intervalDays?: number | null;
  intervalMonths?: number | null;
  anchorDay?: number | null;
  endOfMonth?: boolean;
  maxOccurrences?: number | null;
  occurrenceCount?: number;
  endDate?: string | null;
  pausedAt?: string | null;
  cancelledAt?: string | null;
  cancellationReason?: string | null;
  trialEndsAt?: string | null;
  snoozedUntil?: string | null;
  reminderDays: number;
  vendor?: string | null;
  priority?: BillPriority;
  tags?: string[];
  priceHistory?: BillPriceHistoryEntry[];
  icon?: string | null;
  category?: string | null;
  notes?: string | null;
  deletedAt?: string | null;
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
  subscriptionStatus?: SubscriptionLifecycleStatus;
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
  intervalDays?: number | null;
  intervalMonths?: number | null;
  endOfMonth?: boolean;
  maxOccurrences?: number | null;
  endDate?: string | null;
  trialEndsAt?: string | null;
  isSubscription?: boolean;
  reminderDays?: number;
  vendor?: string | null;
  priority?: BillPriority;
  tags?: string[];
  icon?: string | null;
  category?: string | null;
  notes?: string | null;
  accountId?: string | null;
}

export interface UpdateBillPayload {
  name?: string;
  amount?: number;
  dueDate?: string;
  recurrence?: BillRecurrence;
  intervalDays?: number | null;
  intervalMonths?: number | null;
  endOfMonth?: boolean;
  maxOccurrences?: number | null;
  endDate?: string | null;
  trialEndsAt?: string | null;
  isSubscription?: boolean;
  reminderDays?: number;
  vendor?: string | null;
  priority?: BillPriority;
  tags?: string[];
  icon?: string | null;
  category?: string | null;
  notes?: string | null;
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
