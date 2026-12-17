import { useBillsStore } from "../../../store/bills/bills.store";
import { useAccountsStore } from "../../../store/accounts/accounts.store";
import { useDashboardStore } from "../../../store/dashboard/dashboard.store";
import { useTransactionStore } from "../../../store/transaction/transaction.store";
import { useAnalyticsStore } from "../../../store/analytics/analytics.store";
import * as billsApi from "../bills.api";
import type { BackendBill } from "../bills.types";

const sampleBill: BackendBill = {
  _id: "bill1",
  userId: "u1",
  accountId: "a1",
  paidTransactionId: null,
  name: "Internet Fiber",
  amount: 999,
  amountPaise: 99900,
  currency: "INR",
  dueDate: "2026-12-20T00:00:00.000Z",
  paidAt: null,
  status: "upcoming",
  isOverdue: false,
  daysUntilDue: 5,
  isSubscription: true,
  recurrence: "monthly",
  reminderDays: 3,
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
};

describe("useBillsStore — Bills & Subscriptions API Integration", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    useBillsStore.getState().resetStore();
  });

  it("fetches bills, upcoming, overdue, and paid history, and refreshes accounts/transactions on payBill", async () => {
    jest.spyOn(billsApi, "getBillsApi").mockResolvedValue({
      items: [sampleBill],
      summary: {
        totalBills: 1,
        upcomingCount: 1,
        overdueCount: 0,
        paidCount: 0,
        totalUpcomingAmount: 999,
        totalUpcomingPaise: 99900,
        totalPaidAmount: 0,
        totalPaidPaise: 0,
      },
      pagination: {
        page: 1,
        limit: 50,
        total: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    });
    jest.spyOn(billsApi, "getUpcomingBillsApi").mockResolvedValue({
      items: [sampleBill],
      totalAmount: 999,
      totalPaise: 99900,
      count: 1,
    });
    jest.spyOn(billsApi, "getOverdueBillsApi").mockResolvedValue({
      items: [],
      totalAmount: 0,
      totalPaise: 0,
      count: 0,
    });
    jest.spyOn(billsApi, "getBillHistoryApi").mockResolvedValue({
      items: [],
      pagination: {
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    });
    jest.spyOn(billsApi, "payBillApi").mockResolvedValue({
      bill: { ...sampleBill, status: "paid", paidTransactionId: "tx1" },
      transaction: {
        _id: "tx1",
        name: "Internet Fiber",
        amount: 999,
        amountPaise: 99900,
        type: "expense",
      },
      nextRecurringBill: {
        ...sampleBill,
        _id: "bill2",
        dueDate: "2027-01-20T00:00:00.000Z",
      },
    });

    const accSpy = jest
      .spyOn(useAccountsStore.getState(), "fetchAccounts")
      .mockResolvedValue([]);
    const accSumSpy = jest
      .spyOn(useAccountsStore.getState(), "fetchAccountsSummary")
      .mockResolvedValue(null);
    const txSpy = jest
      .spyOn(useTransactionStore.getState(), "fetchTransactions")
      .mockResolvedValue(undefined);
    const txSumSpy = jest
      .spyOn(useTransactionStore.getState(), "fetchTransactionSummary")
      .mockResolvedValue(undefined);
    const dashSpy = jest
      .spyOn(useDashboardStore.getState(), "fetchOverview")
      .mockResolvedValue(null);
    const analyticsSpy = jest
      .spyOn(useAnalyticsStore.getState(), "fetchOverview")
      .mockResolvedValue(null);

    await useBillsStore.getState().fetchAllBillsData();
    expect(useBillsStore.getState().upcomingBills).toHaveLength(1);

    const payRes = await useBillsStore
      .getState()
      .payBill("bill1", { accountId: "a1", idempotencyKey: "idem-bill1" });
    expect(payRes.bill.status).toBe("paid");
    expect(payRes.nextRecurringBill?._id).toBe("bill2");
    expect(billsApi.payBillApi).toHaveBeenCalledWith("bill1", {
      accountId: "a1",
      idempotencyKey: "idem-bill1",
    });
    expect(accSpy).toHaveBeenCalledTimes(1);
    expect(accSumSpy).toHaveBeenCalledTimes(1);
    expect(txSpy).toHaveBeenCalledTimes(1);
    expect(txSumSpy).toHaveBeenCalledTimes(1);
    expect(dashSpy).toHaveBeenCalledTimes(1);
    expect(analyticsSpy).toHaveBeenCalledTimes(1);
  });

  it("supports pauseSubscription, resumeSubscription, and cancelSubscription", async () => {
    jest.spyOn(billsApi, "pauseSubscriptionApi").mockResolvedValue({
      ...sampleBill,
      subscriptionStatus: "paused",
    });
    jest.spyOn(billsApi, "resumeSubscriptionApi").mockResolvedValue({
      ...sampleBill,
      subscriptionStatus: "active",
    });
    jest.spyOn(billsApi, "cancelSubscriptionApi").mockResolvedValue({
      ...sampleBill,
      subscriptionStatus: "cancelled",
    });
    jest.spyOn(useBillsStore.getState(), "fetchAllBillsData").mockResolvedValue(undefined);
    jest.spyOn(useDashboardStore.getState(), "fetchOverview").mockResolvedValue(null);
    jest.spyOn(useAccountsStore.getState(), "fetchAccounts").mockResolvedValue([]);
    jest.spyOn(useAccountsStore.getState(), "fetchAccountsSummary").mockResolvedValue(null);
    jest.spyOn(useTransactionStore.getState(), "fetchTransactions").mockResolvedValue(undefined);
    jest.spyOn(useTransactionStore.getState(), "fetchTransactionSummary").mockResolvedValue(undefined);
    const analyticsSpy = jest
      .spyOn(useAnalyticsStore.getState(), "fetchOverview")
      .mockResolvedValue(null);

    const paused = await useBillsStore.getState().pauseSubscription("bill1");
    expect(paused.subscriptionStatus).toBe("paused");

    const resumed = await useBillsStore.getState().resumeSubscription("bill1");
    expect(resumed.subscriptionStatus).toBe("active");

    const cancelled = await useBillsStore.getState().cancelSubscription("bill1");
    expect(cancelled.subscriptionStatus).toBe("cancelled");
    expect(analyticsSpy).toHaveBeenCalledTimes(3);
  });

  it("supports undoPayment and refreshes accounts, transactions, dashboard, and insights", async () => {
    jest.spyOn(billsApi, "undoBillPaymentApi").mockResolvedValue({
      bill: { ...sampleBill, status: "upcoming", paidTransactionId: null },
      undone: true,
    });
    jest.spyOn(useBillsStore.getState(), "fetchAllBillsData").mockResolvedValue(undefined);
    const dashSpy = jest.spyOn(useDashboardStore.getState(), "fetchOverview").mockResolvedValue(null);
    const accSpy = jest.spyOn(useAccountsStore.getState(), "fetchAccounts").mockResolvedValue([]);
    jest.spyOn(useAccountsStore.getState(), "fetchAccountsSummary").mockResolvedValue(null);
    const txSpy = jest.spyOn(useTransactionStore.getState(), "fetchTransactions").mockResolvedValue(undefined);
    jest.spyOn(useTransactionStore.getState(), "fetchTransactionSummary").mockResolvedValue(undefined);
    const analyticsSpy = jest
      .spyOn(useAnalyticsStore.getState(), "fetchOverview")
      .mockResolvedValue(null);

    const res = await useBillsStore.getState().undoPayment("bill1");
    expect(res.undone).toBe(true);
    expect(res.bill.status).toBe("upcoming");
    expect(dashSpy).toHaveBeenCalled();
    expect(accSpy).toHaveBeenCalled();
    expect(txSpy).toHaveBeenCalled();
    expect(analyticsSpy).toHaveBeenCalled();
  });

  it("supports restoreBill and snoozeBill with global finance refresh", async () => {
    jest.spyOn(billsApi, "restoreBillApi").mockResolvedValue(sampleBill);
    jest.spyOn(billsApi, "snoozeBillApi").mockResolvedValue({
      ...sampleBill,
      snoozedUntil: "2026-12-21T00:00:00.000Z",
    });
    jest.spyOn(useBillsStore.getState(), "fetchAllBillsData").mockResolvedValue(undefined);
    jest.spyOn(useDashboardStore.getState(), "fetchOverview").mockResolvedValue(null);
    jest.spyOn(useAccountsStore.getState(), "fetchAccounts").mockResolvedValue([]);
    jest.spyOn(useAccountsStore.getState(), "fetchAccountsSummary").mockResolvedValue(null);
    jest.spyOn(useTransactionStore.getState(), "fetchTransactions").mockResolvedValue(undefined);
    jest.spyOn(useTransactionStore.getState(), "fetchTransactionSummary").mockResolvedValue(undefined);
    const analyticsSpy = jest
      .spyOn(useAnalyticsStore.getState(), "fetchOverview")
      .mockResolvedValue(null);

    const restored = await useBillsStore.getState().restoreBill("bill1");
    expect(restored._id).toBe("bill1");

    const snoozed = await useBillsStore.getState().snoozeBill("bill1", 1);
    expect(snoozed.snoozedUntil).toBeTruthy();
    expect(analyticsSpy).toHaveBeenCalledTimes(2);
  });

  it("handles fetchMoreHistory errors gracefully by setting store error", async () => {
    useBillsStore.setState({
      historyPagination: {
        page: 1,
        limit: 20,
        total: 40,
        totalPages: 2,
        hasNextPage: true,
        hasPreviousPage: false,
      },
    });
    jest
      .spyOn(billsApi, "getBillHistoryApi")
      .mockRejectedValue(new Error("Network timeout"));

    await expect(
      useBillsStore.getState().fetchMoreHistory(),
    ).resolves.toBeUndefined();
    expect(useBillsStore.getState().error).toBe("Network timeout");
    expect(useBillsStore.getState().isLoadingMoreHistory).toBe(false);
  });

  it("fetches deleted bills, removes restored bill from deletedBills, and forwards cancel reason and custom snoozeDays", async () => {
    const deletedItem = {
      ...sampleBill,
      _id: "del-1",
      deletedAt: "2026-12-17T10:00:00.000Z",
    };
    jest.spyOn(billsApi, "getDeletedBillsApi").mockResolvedValue({
      items: [deletedItem],
      pagination: {
        page: 1,
        limit: 50,
        total: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    });
    jest.spyOn(billsApi, "restoreBillApi").mockResolvedValue(sampleBill);
    const cancelSpy = jest
      .spyOn(billsApi, "cancelSubscriptionApi")
      .mockResolvedValue({
        ...sampleBill,
        subscriptionStatus: "cancelled",
        cancellationReason: "Too expensive",
      });
    const snoozeSpy = jest
      .spyOn(billsApi, "snoozeBillApi")
      .mockResolvedValue({
        ...sampleBill,
        snoozedUntil: "2026-12-31T00:00:00.000Z",
      });
    jest.spyOn(useBillsStore.getState(), "fetchAllBillsData").mockResolvedValue(undefined);
    jest.spyOn(useDashboardStore.getState(), "fetchOverview").mockResolvedValue(null);
    jest.spyOn(useAccountsStore.getState(), "fetchAccounts").mockResolvedValue([]);
    jest.spyOn(useAccountsStore.getState(), "fetchAccountsSummary").mockResolvedValue(null);
    jest.spyOn(useTransactionStore.getState(), "fetchTransactions").mockResolvedValue(undefined);
    jest.spyOn(useTransactionStore.getState(), "fetchTransactionSummary").mockResolvedValue(undefined);
    jest.spyOn(useAnalyticsStore.getState(), "fetchOverview").mockResolvedValue(null);

    await useBillsStore.getState().fetchDeletedBills();
    expect(useBillsStore.getState().deletedBills).toHaveLength(1);

    await useBillsStore.getState().restoreBill("del-1");
    expect(useBillsStore.getState().deletedBills).toHaveLength(0);

    await useBillsStore.getState().cancelSubscription("bill1", "Too expensive");
    expect(cancelSpy).toHaveBeenCalledWith("bill1", "Too expensive");

    await useBillsStore.getState().snoozeBill("bill1", 14);
    expect(snoozeSpy).toHaveBeenCalledWith("bill1", 14);
  });
});
