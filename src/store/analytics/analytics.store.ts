import { create } from "zustand";
import {
  getAnalyticsOverview,
  getCashflowForecast,
  getMoneyHealth,
  getMonthlyReport,
  getUnusualSpending,
} from "../../services/analytics/analytics.api";
import type {
  AnalyticsOverviewResponse,
  AnalyticsPeriod,
  CashflowForecastResponse,
  MoneyHealthResponse,
  MonthlyReportResponse,
  UnusualSpendingResponse,
} from "../../services/analytics/analytics.types";

interface AnalyticsStoreState {
  overview: AnalyticsOverviewResponse | null;
  moneyHealth: MoneyHealthResponse | null;
  cashflowForecast: CashflowForecastResponse | null;
  unusualSpending: UnusualSpendingResponse | null;
  monthlyReport: MonthlyReportResponse | null;

  period: AnalyticsPeriod;
  forecastDays: number;
  selectedMonth: string | undefined;

  loadingOverview: boolean;
  loadingMoneyHealth: boolean;
  loadingForecast: boolean;
  loadingUnusual: boolean;
  loadingReport: boolean;

  errorOverview: string | null;
  errorMoneyHealth: string | null;
  errorForecast: string | null;
  errorUnusual: string | null;
  errorReport: string | null;

  fetchOverview: (params?: {
    period?: AnalyticsPeriod;
    startDate?: string;
    endDate?: string;
    force?: boolean;
  }) => Promise<AnalyticsOverviewResponse | null>;
  fetchMoneyHealth: (month?: string) => Promise<MoneyHealthResponse | null>;
  fetchCashflowForecast: (
    days?: number,
  ) => Promise<CashflowForecastResponse | null>;
  fetchUnusualSpending: (params?: {
    month?: string;
    thresholdPct?: number;
  }) => Promise<UnusualSpendingResponse | null>;
  fetchMonthlyReport: (month?: string) => Promise<MonthlyReportResponse | null>;
  refreshAnalytics: () => Promise<void>;
  reset: () => void;
}

let inFlightOverviewKey: string | null = null;
let inFlightOverviewPromise: Promise<AnalyticsOverviewResponse | null> | null =
  null;

export const useAnalyticsStore = create<AnalyticsStoreState>((set, get) => ({
  overview: null,
  moneyHealth: null,
  cashflowForecast: null,
  unusualSpending: null,
  monthlyReport: null,

  period: "6m",
  forecastDays: 30,
  selectedMonth: undefined,

  loadingOverview: false,
  loadingMoneyHealth: false,
  loadingForecast: false,
  loadingUnusual: false,
  loadingReport: false,

  errorOverview: null,
  errorMoneyHealth: null,
  errorForecast: null,
  errorUnusual: null,
  errorReport: null,

  fetchOverview: async (params = {}) => {
    const period = params.period ?? get().period;
    const key = `${period}:${params.startDate ?? ""}:${params.endDate ?? ""}`;

    if (inFlightOverviewPromise && inFlightOverviewKey === key && !params.force) {
      return inFlightOverviewPromise;
    }

    set({ period, loadingOverview: true, errorOverview: null });

    const task = (async () => {
      try {
        const data = await getAnalyticsOverview({
          period,
          startDate: params.startDate,
          endDate: params.endDate,
        });
        set({ overview: data, loadingOverview: false });
        return data;
      } catch (err) {
        set({
          loadingOverview: false,
          errorOverview:
            err instanceof Error
              ? err.message
              : "Failed to load analytics overview",
        });
        return null;
      } finally {
        if (inFlightOverviewKey === key) {
          inFlightOverviewKey = null;
          inFlightOverviewPromise = null;
        }
      }
    })();

    inFlightOverviewKey = key;
    inFlightOverviewPromise = task;
    return task;
  },

  fetchMoneyHealth: async (month) => {
    set({ loadingMoneyHealth: true, errorMoneyHealth: null });
    try {
      const data = await getMoneyHealth(month ? { month } : undefined);
      set({ moneyHealth: data, loadingMoneyHealth: false });
      return data;
    } catch (err) {
      set({
        loadingMoneyHealth: false,
        errorMoneyHealth:
          err instanceof Error ? err.message : "Failed to load money health",
      });
      return null;
    }
  },

  fetchCashflowForecast: async (days) => {
    const horizon = days ?? get().forecastDays;
    set({
      forecastDays: horizon,
      loadingForecast: true,
      errorForecast: null,
    });
    try {
      const data = await getCashflowForecast({ days: horizon });
      set({ cashflowForecast: data, loadingForecast: false });
      return data;
    } catch (err) {
      set({
        loadingForecast: false,
        errorForecast:
          err instanceof Error
            ? err.message
            : "Failed to load cashflow forecast",
      });
      return null;
    }
  },

  fetchUnusualSpending: async (params) => {
    set({ loadingUnusual: true, errorUnusual: null });
    try {
      const data = await getUnusualSpending(params);
      set({ unusualSpending: data, loadingUnusual: false });
      return data;
    } catch (err) {
      set({
        loadingUnusual: false,
        errorUnusual:
          err instanceof Error
            ? err.message
            : "Failed to load unusual spending",
      });
      return null;
    }
  },

  fetchMonthlyReport: async (month) => {
    set({
      selectedMonth: month,
      loadingReport: true,
      errorReport: null,
    });
    try {
      const data = await getMonthlyReport(month ? { month } : undefined);
      set({ monthlyReport: data, loadingReport: false });
      return data;
    } catch (err) {
      set({
        loadingReport: false,
        errorReport:
          err instanceof Error ? err.message : "Failed to load monthly report",
      });
      return null;
    }
  },

  refreshAnalytics: async () => {
    const { period, forecastDays, selectedMonth } = get();
    await Promise.all([
      get().fetchOverview({ period, force: true }),
      get().fetchMoneyHealth(selectedMonth),
      get().fetchCashflowForecast(forecastDays),
      get().fetchUnusualSpending(
        selectedMonth ? { month: selectedMonth } : undefined,
      ),
      get().fetchMonthlyReport(selectedMonth),
    ]);
  },

  reset: () => {
    inFlightOverviewKey = null;
    inFlightOverviewPromise = null;
    set({
      overview: null,
      moneyHealth: null,
      cashflowForecast: null,
      unusualSpending: null,
      monthlyReport: null,
      period: "6m",
      forecastDays: 30,
      selectedMonth: undefined,
      loadingOverview: false,
      loadingMoneyHealth: false,
      loadingForecast: false,
      loadingUnusual: false,
      loadingReport: false,
      errorOverview: null,
      errorMoneyHealth: null,
      errorForecast: null,
      errorUnusual: null,
      errorReport: null,
    });
  },
}));
