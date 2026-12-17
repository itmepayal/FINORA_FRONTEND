import { apiRequest } from "../apiClient";
import type {
  BackendBudget,
  BudgetAlertsResponse,
  BudgetDetailResponse,
  BudgetProgressResponse,
  BudgetSummaryParams,
  BudgetSummaryResponse,
  BudgetTransactionsParams,
  BudgetTransactionsResponse,
  CreateBudgetPayload,
  ListBudgetsParams,
  ListBudgetsResponse,
  UpdateBudgetPayload,
} from "./budgets.types";

function buildQuery(params: Record<string, unknown>): string {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      sp.append(key, String(value));
    }
  });
  const str = sp.toString();
  return str ? `?${str}` : "";
}

function getLocalTzOffsetMinutes(): number {
  return -new Date().getTimezoneOffset();
}

export async function getBudgetSummaryApi(
  params: BudgetSummaryParams = {},
): Promise<BudgetSummaryResponse> {
  const qs = buildQuery({
    tzOffsetMinutes: getLocalTzOffsetMinutes(),
    ...(params as Record<string, unknown>),
  });
  return apiRequest<BudgetSummaryResponse>(`/budgets/summary${qs}`, {
    method: "GET",
  });
}

export async function getBudgetAlertsApi(): Promise<BudgetAlertsResponse> {
  return apiRequest<BudgetAlertsResponse>("/budgets/alerts", {
    method: "GET",
  });
}

export async function getBudgetsApi(
  params: ListBudgetsParams = {},
): Promise<ListBudgetsResponse> {
  const qs = buildQuery({
    tzOffsetMinutes: getLocalTzOffsetMinutes(),
    ...(params as Record<string, unknown>),
  });
  return apiRequest<ListBudgetsResponse>(`/budgets${qs}`, {
    method: "GET",
  });
}

export async function createBudgetApi(
  payload: CreateBudgetPayload,
): Promise<BackendBudget> {
  const data = await apiRequest<{ budget: BackendBudget }>("/budgets", {
    method: "POST",
    body: payload,
  });
  return data.budget;
}

export async function getBudgetByIdApi(
  id: string,
): Promise<BudgetDetailResponse> {
  return apiRequest<BudgetDetailResponse>(
    `/budgets/${encodeURIComponent(id)}`,
    { method: "GET" },
  );
}

export async function updateBudgetApi(
  id: string,
  payload: UpdateBudgetPayload,
): Promise<BackendBudget> {
  const data = await apiRequest<{ budget: BackendBudget }>(
    `/budgets/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: payload,
    },
  );
  return data.budget;
}

export async function deleteBudgetApi(id: string): Promise<void> {
  await apiRequest<null>(`/budgets/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function getBudgetProgressApi(
  id: string,
): Promise<BudgetProgressResponse> {
  return apiRequest<BudgetProgressResponse>(
    `/budgets/${encodeURIComponent(id)}/progress`,
    { method: "GET" },
  );
}

export async function getBudgetTransactionsApi(
  id: string,
  params: BudgetTransactionsParams = {},
): Promise<BudgetTransactionsResponse> {
  const qs = buildQuery(params as Record<string, unknown>);
  return apiRequest<BudgetTransactionsResponse>(
    `/budgets/${encodeURIComponent(id)}/transactions${qs}`,
    { method: "GET" },
  );
}
