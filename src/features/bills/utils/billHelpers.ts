import type {
  BackendBill,
  BillPriceHistoryEntry,
  BillPriority,
  BillRecurrence,
  CreateBillPayload,
  UpdateBillPayload,
} from "../../../services/bills/bills.types";

export type BillsTabFilter =
  | "Upcoming"
  | "Paid"
  | "Subscriptions"
  | "Paused"
  | "Cancelled"
  | "Trash";

export type CustomRecurrenceUnit = "days" | "months";

export const BILL_PRIORITY_OPTIONS: readonly BillPriority[] = [
  "low",
  "medium",
  "high",
];

export const SUGGESTED_BILL_TAGS: readonly string[] = [
  "utilities",
  "housing",
  "streaming",
  "work",
  "health",
  "essential",
  "auto-pay",
];

export const CANCELLATION_REASON_PRESETS: readonly string[] = [
  "Too expensive",
  "Not using enough",
  "Switched to another service",
  "Temporary break",
  "Free trial ended",
];

export const SNOOZE_QUICK_DAYS: readonly number[] = [1, 3, 7, 14];

export function isValidIsoDateYmd(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return false;
  const normalized = `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, "0")}-${String(parsed.getDate()).padStart(2, "0")}`;
  return normalized === value;
}

export function normalizeTagInput(raw: string): string {
  return raw.trim().slice(0, 24);
}

export function parseSnoozeDaysInput(raw: string): number | null {
  const num = Number(raw.trim());
  if (!Number.isInteger(num) || num < 1 || num > 30) return null;
  return num;
}

export function monthlyEquivalentAmount(bill: BackendBill): number {
  if (bill.recurrence === "weekly") return Math.round((bill.amount * 52) / 12);
  if (bill.recurrence === "biweekly") return Math.round((bill.amount * 26) / 12);
  if (bill.recurrence === "quarterly") return Math.round(bill.amount / 3);
  if (bill.recurrence === "half_yearly") return Math.round(bill.amount / 6);
  if (bill.recurrence === "yearly") return Math.round(bill.amount / 12);
  if (bill.recurrence === "custom") {
    if (bill.intervalMonths && bill.intervalMonths > 0) {
      return Math.round(bill.amount / bill.intervalMonths);
    }
    const days = bill.intervalDays && bill.intervalDays > 0 ? bill.intervalDays : 30;
    return Math.round((bill.amount * 30) / days);
  }
  if (bill.recurrence === "once") return 0;
  return bill.amount;
}

export function annualEquivalentAmount(bill: BackendBill): number {
  if (bill.recurrence === "weekly") return Math.round(bill.amount * 52);
  if (bill.recurrence === "biweekly") return Math.round(bill.amount * 26);
  if (bill.recurrence === "quarterly") return Math.round(bill.amount * 4);
  if (bill.recurrence === "half_yearly") return Math.round(bill.amount * 2);
  if (bill.recurrence === "yearly") return Math.round(bill.amount);
  if (bill.recurrence === "custom") {
    if (bill.intervalMonths && bill.intervalMonths > 0) {
      return Math.round((bill.amount * 12) / bill.intervalMonths);
    }
    const days = bill.intervalDays && bill.intervalDays > 0 ? bill.intervalDays : 30;
    return Math.round((bill.amount * 365) / days);
  }
  if (bill.recurrence === "once") return 0;
  return Math.round(bill.amount * 12);
}

export function getActiveSubscriptions(backendBills: BackendBill[]): BackendBill[] {
  return backendBills.filter(
    (b) =>
      b.isSubscription &&
      b.status !== "paid" &&
      b.subscriptionStatus !== "paused" &&
      b.subscriptionStatus !== "cancelled",
  );
}

export function filterAndSortBackendBills(params: {
  filter: BillsTabFilter;
  backendBills: BackendBill[];
  upcomingBills: BackendBill[];
  overdueBills: BackendBill[];
  paidHistory: BackendBill[];
  deletedBills?: BackendBill[];
  searchQuery: string;
  sortBy: "dueDate" | "amount";
}): BackendBill[] {
  const {
    filter,
    backendBills,
    upcomingBills,
    overdueBills,
    paidHistory,
    deletedBills = [],
    searchQuery,
    sortBy,
  } = params;

  const rawVisibleBackendBills: BackendBill[] =
    filter === "Upcoming"
      ? [
          ...overdueBills,
          ...upcomingBills.filter((u) => !overdueBills.some((o) => o._id === u._id)),
        ].filter(
          (b) =>
            b.subscriptionStatus !== "paused" &&
            b.subscriptionStatus !== "cancelled",
        )
      : filter === "Paid"
        ? [...paidHistory].sort(
            (a, b) =>
              new Date(b.paidAt ?? b.dueDate).getTime() -
              new Date(a.paidAt ?? a.dueDate).getTime(),
          )
        : filter === "Trash"
          ? [...deletedBills]
          : filter === "Paused"
            ? backendBills.filter(
                (b) => b.status !== "paid" && b.subscriptionStatus === "paused",
              )
            : filter === "Cancelled"
              ? backendBills.filter(
                  (b) => b.status !== "paid" && b.subscriptionStatus === "cancelled",
                )
              : backendBills.filter(
                  (b) =>
                    b.isSubscription &&
                    b.status !== "paid" &&
                    b.subscriptionStatus !== "paused" &&
                    b.subscriptionStatus !== "cancelled",
                );

  return rawVisibleBackendBills
    .filter((b) => {
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        (b.vendor ?? "").toLowerCase().includes(q) ||
        (b.tags ?? []).some((t) => t.toLowerCase().includes(q))
      );
    })
    .sort((a, b) => {
      if (filter === "Paid" || filter === "Trash") return 0;
      if (sortBy === "amount") return b.amountPaise - a.amountPaise;
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
    });
}

export interface BillEditorValidationInput {
  isPaidEditing: boolean;
  name: string;
  amount: string;
  parsedAmount: number;
  dueDate: string;
  recurrence: BillRecurrence;
  customUnit: CustomRecurrenceUnit;
  intervalDays: string;
  intervalMonths: string;
  maxOccurrences: string;
  endDate: string;
  trialEnabled: boolean;
  trialEndsAt: string;
  reminderDays: string;
  tags: string[];
}

export function validateBillEditorInput(
  input: BillEditorValidationInput,
): string | null {
  if (!input.name.trim()) {
    return "Enter a bill or subscription name.";
  }

  const reminder = Number(input.reminderDays);
  if (!Number.isInteger(reminder) || reminder < 0 || reminder > 60) {
    return "Reminder days must be a whole number from 0 to 60.";
  }

  if (input.isPaidEditing) {
    return null;
  }

  if (!Number.isFinite(input.parsedAmount) || input.parsedAmount <= 0) {
    return "Enter a valid positive amount.";
  }

  if (!isValidIsoDateYmd(input.dueDate)) {
    return "Enter a valid due date in YYYY-MM-DD format.";
  }

  if (input.recurrence === "custom") {
    if (input.customUnit === "months") {
      const m = Number(input.intervalMonths);
      if (!Number.isInteger(m) || m < 1 || m > 120) {
        return "Custom month interval must be between 1 and 120.";
      }
    } else {
      const d = Number(input.intervalDays);
      if (!Number.isInteger(d) || d < 1 || d > 3650) {
        return "Custom day interval must be between 1 and 3650.";
      }
    }
  }

  if (input.maxOccurrences.trim()) {
    const occ = Number(input.maxOccurrences.trim());
    if (!Number.isInteger(occ) || occ < 1 || occ > 1000) {
      return "Max occurrences must be a whole number from 1 to 1000.";
    }
  }

  if (input.endDate.trim() && !isValidIsoDateYmd(input.endDate.trim())) {
    return "End date must be in YYYY-MM-DD format.";
  }

  if (input.trialEnabled && !isValidIsoDateYmd(input.trialEndsAt.trim())) {
    return "Trial end date must be in YYYY-MM-DD format.";
  }

  if (input.tags.length > 10) {
    return "You can add at most 10 tags.";
  }
  if (input.tags.some((t) => t.trim().length < 1 || t.trim().length > 24)) {
    return "Each tag must be between 1 and 24 characters.";
  }

  return null;
}

export interface BillPayloadInput {
  name: string;
  amount: number;
  dueDate: string;
  recurrence: BillRecurrence;
  customUnit?: CustomRecurrenceUnit;
  parsedIntervalDays: number;
  parsedIntervalMonths?: number;
  endOfMonth?: boolean;
  maxOccurrences?: string;
  endDate?: string;
  trialEnabled?: boolean;
  trialEndsAt?: string;
  subscription: boolean;
  reminderDays: number;
  billIcon: string;
  vendor: string;
  priority?: BillPriority;
  tags?: string[];
  notes: string;
  accountId: string;
}

function buildSharedFields(input: BillPayloadInput) {
  const isCustom = input.recurrence === "custom";
  const unit = input.customUnit ?? "days";
  const intervalDays =
    isCustom && unit === "days" ? input.parsedIntervalDays : null;
  const intervalMonths =
    isCustom && unit === "months" ? (input.parsedIntervalMonths ?? 1) : null;
  const maxOccTrimmed = (input.maxOccurrences ?? "").trim();
  const endDateTrimmed = (input.endDate ?? "").trim();
  const trialTrimmed = (input.trialEndsAt ?? "").trim();

  return {
    name: input.name.trim(),
    amount: input.amount,
    dueDate: input.dueDate,
    recurrence: input.recurrence,
    intervalDays,
    intervalMonths,
    endOfMonth: input.recurrence === "once" ? false : Boolean(input.endOfMonth),
    maxOccurrences:
      input.recurrence === "once" || !maxOccTrimmed
        ? null
        : Number(maxOccTrimmed),
    endDate:
      input.recurrence === "once" || !endDateTrimmed ? null : endDateTrimmed,
    trialEndsAt:
      input.subscription && input.trialEnabled && trialTrimmed
        ? trialTrimmed
        : null,
    isSubscription: input.subscription,
    reminderDays: input.reminderDays,
    icon: input.subscription ? "subscription" : input.billIcon,
    category: input.subscription ? "subscription" : input.billIcon,
    vendor: input.vendor.trim() || null,
    priority: input.priority ?? "medium",
    tags: (input.tags ?? []).map((t) => t.trim()).filter(Boolean).slice(0, 10),
    notes: input.notes.trim() || null,
    accountId: input.accountId || null,
  };
}

export function buildCreateBillPayload(
  input: BillPayloadInput,
): CreateBillPayload {
  return {
    ...buildSharedFields(input),
    currency: "INR",
  };
}

export function buildUpdateBillPayload(
  input: BillPayloadInput,
): UpdateBillPayload {
  return buildSharedFields(input);
}

export interface PriceHistoryRow {
  previousAmount: number;
  newAmount: number;
  deltaAmount: number;
  changedAt: string;
}

export function buildPriceHistoryRows(
  priceHistory: BillPriceHistoryEntry[] | undefined,
  currentAmount: number,
): PriceHistoryRow[] {
  if (!priceHistory || priceHistory.length === 0) return [];
  return priceHistory.map((entry, idx) => {
    const nextEntry = priceHistory[idx + 1];
    const newAmount = nextEntry ? nextEntry.amount : currentAmount;
    const deltaPaise =
      Math.round(newAmount * 100) - Math.round(entry.amount * 100);
    return {
      previousAmount: entry.amount,
      newAmount,
      deltaAmount: deltaPaise / 100,
      changedAt: entry.changedAt,
    };
  });
}
