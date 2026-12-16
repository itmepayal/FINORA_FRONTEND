import { apiRequest } from "../apiClient";
import type {
  DashboardCashflowParams,
  DashboardCashflowResponse,
  DashboardOverviewParams,
  DashboardOverviewResponse,
} from "./dashboard.types";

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

export async function getDashboardOverviewApi(
  params: DashboardOverviewParams = {},
): Promise<DashboardOverviewResponse> {
  const qs = buildQuery(params as Record<string, unknown>);
  return apiRequest<DashboardOverviewResponse>(`/dashboard/overview${qs}`, {
    method: "GET",
  });
}

export async function getDashboardCashflowApi(
  params: DashboardCashflowParams = {},
): Promise<DashboardCashflowResponse> {
  const qs = buildQuery(params as Record<string, unknown>);
  return apiRequest<DashboardCashflowResponse>(`/dashboard/cashflow${qs}`, {
    method: "GET",
  });
}
