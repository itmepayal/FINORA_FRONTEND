import { useBillsStore } from "../../../store/bills/bills.store";
import { useAccountsStore } from "../../../store/accounts/accounts.store";
import { useDashboardStore } from "../../../store/dashboard/dashboard.store";
import { useTransactionStore } from "../../../store/transaction/transaction.store";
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
  });
});
