import {
  clearAuthSession,
  saveAuthTokens,
} from "../../../features/auth/services/authSession.service";
import { useAnalyticsStore } from "../../../store/analytics/analytics.store";

const mockSecureStoreMem = new Map<string, string>();
jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(async (k: string) => mockSecureStoreMem.get(k) ?? null),
  setItemAsync: jest.fn(async (k: string, v: string) => {
    mockSecureStoreMem.set(k, v);
  }),
  deleteItemAsync: jest.fn(async (k: string) => {
    mockSecureStoreMem.delete(k);
  }),
}));

function mockJsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

describe("Analytics API & Zustand Store Integration (All 5 Endpoints)", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(async () => {
    mockSecureStoreMem.clear();
    await clearAuthSession();
    useAnalyticsStore.getState().reset();
    await saveAuthTokens({
      accessToken: "analytics-access-token",
      refreshToken: "analytics-refresh-token",
    });
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it("integrates overview, money-health, cashflow-forecast, unusual-spending, and monthly-report", async () => {
    const fetchMock = jest
      .fn()
      // 1. overview
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          success: true,
          data: {
            period: "6m",
            dateRange: {
              startDate: "2026-07-01T00:00:00.000Z",
              endDate: "2026-12-31T23:59:59.999Z",
              label: "Last 6 months",
            },
            totals: {
              incomePaise: 10000000,
              income: 100000,
              expensePaise: 3000000,
              expense: 30000,
              netSavingsPaise: 7000000,
              netSavings: 70000,
              savingsRate: 70,
              transactionCount: 12,
            },
            comparison: {
              prevIncomePaise: 9000000,
              prevIncome: 90000,
              prevExpensePaise: 2500000,
              prevExpense: 25000,
              incomeChangePct: 11.1,
              expenseChangePct: 20,
            },
            buckets: [
              {
                key: "2026-12",
                label: "Dec",
                incomePaise: 10000000,
                income: 100000,
                expensePaise: 3000000,
                expense: 30000,
                netPaise: 7000000,
                net: 70000,
              },
            ],
            categoryBreakdown: [
              {
                categoryId: "c1",
                name: "Food",
                icon: "utensils",
                color: "#10B981",
                totalPaise: 3000000,
                total: 30000,
                percentage: 100,
                transactionCount: 5,
              },
            ],
            topExpenses: [],
          },
        }),
      )
      // 2. money-health
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          success: true,
          data: {
            month: "2026-12",
            score: 88,
            grade: "Excellent",
            pillars: {
              savingsRate: { score: 25, maxScore: 25, valuePct: 70 },
              budgetAdherence: {
                score: 20,
                maxScore: 20,
                withinLimit: 2,
                totalBudgets: 2,
              },
              emergencyRunway: { score: 20, maxScore: 25, months: 4.8 },
              debtToAsset: { score: 15, maxScore: 15, ratio: 0 },
              billTimeliness: { score: 8, maxScore: 15, overdueCount: 1 },
            },
            recommendations: ["Pay overdue bill promptly."],
          },
        }),
      )
      // 3. cashflow-forecast
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          success: true,
          data: {
            horizonDays: 30,
            currentBalancePaise: 5000000,
            currentBalance: 50000,
            projectedEndBalancePaise: 6500000,
            projectedEndBalance: 65000,
            lowestProjectedBalancePaise: 4500000,
            lowestProjectedBalance: 45000,
            upcomingBillsTotalPaise: 500000,
            upcomingBillsTotal: 5000,
            avgDailyIncomePaise: 300000,
            avgDailyExpensePaise: 100000,
            safeDailySpendPaise: 150000,
            safeDailySpend: 1500,
            runwayDays: null,
            riskLevel: "low",
            timeline: [],
          },
        }),
      )
      // 4. unusual-spending
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          success: true,
          data: {
            month: "2026-12",
            thresholdPct: 35,
            anomalyCount: 1,
            anomalies: [
              {
                kind: "category_spike",
                severity: "warning",
                title: "Food spending spike",
                description: "Food is 50% above your 3-month average.",
                categoryId: "c1",
                categoryName: "Food",
                currentPaise: 1500000,
                currentAmount: 15000,
                baselinePaise: 1000000,
                baselineAmount: 10000,
                deviationPct: 50,
              },
            ],
          },
        }),
      )
      // 5. monthly-report
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          success: true,
          data: {
            month: "2026-12",
            label: "December 2026",
            summary: {
              incomePaise: 10000000,
              income: 100000,
              expensePaise: 3000000,
              expense: 30000,
              netSavingsPaise: 7000000,
              netSavings: 70000,
              savingsRate: 70,
              transactionCount: 12,
            },
            comparison: {
              prevIncomePaise: 9000000,
              prevIncome: 90000,
              prevExpensePaise: 2500000,
              prevExpense: 25000,
              incomeChangePct: 11.1,
              expenseChangePct: 20,
            },
            categoryBreakdown: [],
            topExpenses: [],
            accountsSnapshot: {
              totalBalance: 50000,
              totalBalancePaise: 5000000,
              accountCount: 2,
            },
            activeBudgetsCount: 2,
            goalsSummary: {
              totalGoals: 1,
              completedGoals: 0,
              totalSavedPaise: 500000,
            },
          },
        }),
      );

    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await useAnalyticsStore.getState().refreshAnalytics();

    const state = useAnalyticsStore.getState();
    expect(state.overview?.totals.netSavings).toBe(70000);
    expect(state.moneyHealth?.score).toBe(88);
    expect(state.cashflowForecast?.projectedEndBalance).toBe(65000);
    expect(state.unusualSpending?.anomalyCount).toBe(1);
    expect(state.monthlyReport?.label).toBe("December 2026");
    expect(fetchMock).toHaveBeenCalledTimes(5);
  });

  it("isolates errors per analytics endpoint", async () => {
    globalThis.fetch = jest.fn().mockResolvedValueOnce(
      mockJsonResponse(500, {
        success: false,
        message: "Analytics error",
      }),
    ) as unknown as typeof fetch;

    const res = await useAnalyticsStore.getState().fetchMoneyHealth();
    expect(res).toBeNull();
    expect(useAnalyticsStore.getState().errorMoneyHealth).toBe("Analytics error");
    expect(useAnalyticsStore.getState().errorOverview).toBeNull();
  });
});
