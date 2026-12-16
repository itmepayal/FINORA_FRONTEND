import { apiRequest } from "../apiClient";
import type {
  AnalyticsOverviewResponse,
  AnalyticsPeriod,
  CashflowForecastResponse,
  MoneyHealthResponse,
  MonthlyReportResponse,
  UnusualSpendingResponse,
} from "./analytics.types";

export async function getAnalyticsOverview(params?: {
  period?: AnalyticsPeriod;
  startDate?: string;
  endDate?: string;
  accountId?: string;
  categoryId?: string;
}): Promise<AnalyticsOverviewResponse> {
  const search = new URLSearchParams();
  if (params?.period) search.set("period", params.period);
  if (params?.startDate) search.set("startDate", params.startDate);
  if (params?.endDate) search.set("endDate", params.endDate);
  if (params?.accountId) search.set("accountId", params.accountId);
  if (params?.categoryId) search.set("categoryId", params.categoryId);
  const qs = search.toString();
  return apiRequest<AnalyticsOverviewResponse>(
    `/analytics/overview${qs ? `?${qs}` : ""}`,
  );
}

export async function getMoneyHealth(params?: {
  month?: string;
}): Promise<MoneyHealthResponse> {
  const qs = params?.month ? `?month=${encodeURIComponent(params.month)}` : "";
  return apiRequest<MoneyHealthResponse>(`/analytics/money-health${qs}`);
}

export async function getCashflowForecast(params?: {
  days?: number;
}): Promise<CashflowForecastResponse> {
  const qs = params?.days ? `?days=${encodeURIComponent(String(params.days))}` : "";
  return apiRequest<CashflowForecastResponse>(
    `/analytics/cashflow-forecast${qs}`,
  );
}

export async function getUnusualSpending(params?: {
  month?: string;
  thresholdPct?: number;
}): Promise<UnusualSpendingResponse> {
  const search = new URLSearchParams();
  if (params?.month) search.set("month", params.month);
  if (params?.thresholdPct !== undefined) {
    search.set("thresholdPct", String(params.thresholdPct));
  }
  const qs = search.toString();
  return apiRequest<UnusualSpendingResponse>(
    `/analytics/unusual-spending${qs ? `?${qs}` : ""}`,
  );
}

export async function getMonthlyReport(params?: {
  month?: string;
}): Promise<MonthlyReportResponse> {
  const qs = params?.month ? `?month=${encodeURIComponent(params.month)}` : "";
  return apiRequest<MonthlyReportResponse>(`/analytics/monthly-report${qs}`);
}
