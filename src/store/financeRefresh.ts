import { useAccountsStore } from "./accounts/accounts.store";
import { useAnalyticsStore } from "./analytics/analytics.store";
import { useBillsStore } from "./bills/bills.store";
import { useDashboardStore } from "./dashboard/dashboard.store";
import { useTransactionStore } from "./transaction/transaction.store";

export async function refreshFinanceData(): Promise<void> {
  await Promise.all([
    useBillsStore
      .getState()
      .fetchAllBillsData()
      .catch(() => undefined),
    useDashboardStore
      .getState()
      .refreshDashboard()
      .catch(() => undefined),
    useAccountsStore
      .getState()
      .fetchAccounts()
      .catch(() => undefined),
    useAccountsStore
      .getState()
      .fetchAccountsSummary()
      .catch(() => undefined),
    useTransactionStore
      .getState()
      .fetchTransactions({ reset: true })
      .catch(() => undefined),
    useTransactionStore
      .getState()
      .fetchTransactionSummary()
      .catch(() => undefined),
    useAnalyticsStore
      .getState()
      .fetchOverview({ force: true })
      .catch(() => undefined),
  ]);
}
