import type { BackendBill } from "../../../services/bills/bills.types";
import {
  annualEquivalentAmount,
  buildCreateBillPayload,
  buildPriceHistoryRows,
  buildUpdateBillPayload,
  filterAndSortBackendBills,
  getActiveSubscriptions,
  parseSnoozeDaysInput,
  validateBillEditorInput,
} from "../utils/billHelpers";

function makeBill(overrides: Partial<BackendBill> = {}): BackendBill {
  return {
    _id: "b1",
    userId: "u1",
    accountId: "acc1",
    paidTransactionId: null,
    name: "Netflix",
    amount: 649,
    amountPaise: 64900,
    currency: "INR",
    dueDate: "2026-12-20T00:00:00.000Z",
    paidAt: null,
    status: "upcoming",
    isOverdue: false,
    daysUntilDue: 3,
    isSubscription: true,
    subscriptionStatus: "active",
    recurrence: "monthly",
    reminderDays: 3,
    vendor: null,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("billHelpers", () => {
  it("excludes paid historical subscription cycles from active subscriptions and Subscriptions tab", () => {
    const bills: BackendBill[] = [
      makeBill({ _id: "paid-1", status: "paid", paidAt: "2026-11-20T00:00:00.000Z" }),
      makeBill({ _id: "upcoming-1", status: "upcoming" }),
      makeBill({
        _id: "paused-1",
        status: "upcoming",
        subscriptionStatus: "paused",
      }),
      makeBill({
        _id: "cancelled-1",
        status: "upcoming",
        subscriptionStatus: "cancelled",
      }),
    ];

    const active = getActiveSubscriptions(bills);
    expect(active.map((b) => b._id)).toEqual(["upcoming-1"]);

    const tabItems = filterAndSortBackendBills({
      filter: "Subscriptions",
      backendBills: bills,
      upcomingBills: [bills[1]],
      overdueBills: [],
      paidHistory: [bills[0]],
      searchQuery: "",
      sortBy: "dueDate",
    });
    expect(tabItems.map((b) => b._id)).toEqual(["upcoming-1"]);
  });

  it("computes exact annualized cost for biweekly (x26), half_yearly (x2), and excludes once", () => {
    expect(annualEquivalentAmount(makeBill({ amount: 1000, recurrence: "biweekly" }))).toBe(26000);
    expect(annualEquivalentAmount(makeBill({ amount: 1500, recurrence: "half_yearly" }))).toBe(3000);
    expect(annualEquivalentAmount(makeBill({ amount: 500, recurrence: "yearly" }))).toBe(500);
    expect(annualEquivalentAmount(makeBill({ amount: 500, recurrence: "once" }))).toBe(0);
  });

  it("includes trimmed vendor (or null) in buildCreateBillPayload", () => {
    const payload = buildCreateBillPayload({
      name: "Fiber Internet",
      amount: 999,
      dueDate: "2026-12-25",
      recurrence: "monthly",
      parsedIntervalDays: 30,
      subscription: true,
      reminderDays: 3,
      billIcon: "internet",
      vendor: "  Airtel Xstream  ",
      notes: "",
      accountId: "acc1",
    });
    expect(payload.vendor).toBe("Airtel Xstream");

    const emptyVendorPayload = buildCreateBillPayload({
      name: "Rent",
      amount: 15000,
      dueDate: "2026-12-25",
      recurrence: "monthly",
      parsedIntervalDays: 30,
      subscription: false,
      reminderDays: 3,
      billIcon: "rent",
      vendor: "   ",
      notes: "",
      accountId: "",
    });
    expect(emptyVendorPayload.vendor).toBeNull();
  });

  it("handles search and sort safely when vendor is null or undefined", () => {
    const bills: BackendBill[] = [
      makeBill({ _id: "b1", name: "Electricity", vendor: undefined, amount: 1200, amountPaise: 120000 }),
      makeBill({ _id: "b2", name: "Internet", vendor: "JioFiber", amount: 999, amountPaise: 99900 }),
    ];
    const matched = filterAndSortBackendBills({
      filter: "Subscriptions",
      backendBills: bills,
      upcomingBills: bills,
      overdueBills: [],
      paidHistory: [],
      searchQuery: "jio",
      sortBy: "amount",
    });
    expect(matched.map((b) => b._id)).toEqual(["b2"]);
  });

  it("filters Trash tab and searches by tag", () => {
    const deleted = makeBill({
      _id: "del-1",
      name: "Cloud Storage",
      tags: ["work", "backup"],
      deletedAt: "2026-12-17T00:00:00.000Z",
    });
    const trash = filterAndSortBackendBills({
      filter: "Trash",
      backendBills: [],
      upcomingBills: [],
      overdueBills: [],
      paidHistory: [],
      deletedBills: [deleted],
      searchQuery: "backup",
      sortBy: "dueDate",
    });
    expect(trash.map((b) => b._id)).toEqual(["del-1"]);
  });

  it("validates advanced recurrence, trial end date, maxOccurrences, and tags", () => {
    const base = {
      isPaidEditing: false,
      name: "Adobe CC",
      amount: "1600",
      parsedAmount: 1600,
      dueDate: "2026-12-25",
      recurrence: "custom" as const,
      customUnit: "months" as const,
      intervalDays: "30",
      intervalMonths: "2",
      maxOccurrences: "12",
      endDate: "2028-12-25",
      trialEnabled: true,
      trialEndsAt: "2026-12-24",
      reminderDays: "3",
      tags: ["work", "design"],
    };

    expect(validateBillEditorInput(base)).toBeNull();
    expect(validateBillEditorInput({ ...base, intervalMonths: "0" })).toContain("1 and 120");
    expect(validateBillEditorInput({ ...base, maxOccurrences: "1001" })).toContain("1 to 1000");
    expect(validateBillEditorInput({ ...base, endDate: "bad-date" })).toContain("YYYY-MM-DD");
    expect(validateBillEditorInput({ ...base, trialEndsAt: "" })).toContain("Trial end date");
    expect(
      validateBillEditorInput({
        ...base,
        tags: Array.from({ length: 11 }, (_, i) => `t${i}`),
      }),
    ).toContain("at most 10 tags");
  });

  it("builds create and update payloads with endOfMonth, maxOccurrences, endDate, intervalMonths, trialEndsAt, priority, and tags", () => {
    const input = {
      name: "Adobe CC",
      amount: 1600,
      dueDate: "2026-12-31",
      recurrence: "custom" as const,
      customUnit: "months" as const,
      parsedIntervalDays: 30,
      parsedIntervalMonths: 2,
      endOfMonth: true,
      maxOccurrences: "6",
      endDate: "2027-12-31",
      trialEnabled: true,
      trialEndsAt: "2026-12-28",
      subscription: true,
      reminderDays: 5,
      billIcon: "subscription",
      vendor: "Adobe",
      priority: "high" as const,
      tags: ["work", "creative"],
      notes: "Team plan",
      accountId: "acc1",
    };

    const created = buildCreateBillPayload(input);
    expect(created).toMatchObject({
      currency: "INR",
      intervalDays: null,
      intervalMonths: 2,
      endOfMonth: true,
      maxOccurrences: 6,
      endDate: "2027-12-31",
      trialEndsAt: "2026-12-28",
      priority: "high",
      tags: ["work", "creative"],
      vendor: "Adobe",
    });

    const updated = buildUpdateBillPayload({ ...input, trialEnabled: false });
    expect(updated.trialEndsAt).toBeNull();
    expect(updated.endOfMonth).toBe(true);
  });

  it("validates custom snoozeDays in 1-30 range and builds complete priceHistory rows", () => {
    expect(parseSnoozeDaysInput("1")).toBe(1);
    expect(parseSnoozeDaysInput("30")).toBe(30);
    expect(parseSnoozeDaysInput("0")).toBeNull();
    expect(parseSnoozeDaysInput("31")).toBeNull();
    expect(parseSnoozeDaysInput("2.5")).toBeNull();

    const rows = buildPriceHistoryRows(
      [
        { amount: 499, amountPaise: 49900, changedAt: "2026-06-01T00:00:00.000Z" },
        { amount: 599, amountPaise: 59900, changedAt: "2026-09-01T00:00:00.000Z" },
      ],
      649,
    );
    expect(rows).toEqual([
      {
        previousAmount: 499,
        newAmount: 599,
        deltaAmount: 100,
        changedAt: "2026-06-01T00:00:00.000Z",
      },
      {
        previousAmount: 599,
        newAmount: 649,
        deltaAmount: 50,
        changedAt: "2026-09-01T00:00:00.000Z",
      },
    ]);
  });
});
