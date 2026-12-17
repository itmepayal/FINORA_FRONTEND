import { apiRequest } from "../apiClient";
import type {
  BackendBill,
  BillHistoryResponse,
  CreateBillPayload,
  ListBillsParams,
  ListBillsResponse,
  PayBillPayload,
  PayBillResponse,
  UpcomingOverdueBillsResponse,
  UpdateBillPayload,
} from "./bills.types";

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

export async function getUpcomingBillsApi(
  days = 30,
): Promise<UpcomingOverdueBillsResponse> {
  return apiRequest<UpcomingOverdueBillsResponse>(
    `/bills/upcoming?days=${encodeURIComponent(String(days))}`,
    { method: "GET" },
  );
}

export async function getOverdueBillsApi(): Promise<UpcomingOverdueBillsResponse> {
  return apiRequest<UpcomingOverdueBillsResponse>("/bills/overdue", {
    method: "GET",
  });
}

export async function getBillHistoryApi(
  params: { page?: number; limit?: number } = {},
): Promise<BillHistoryResponse> {
  const qs = buildQuery(params as Record<string, unknown>);
  return apiRequest<BillHistoryResponse>(`/bills/history${qs}`, {
    method: "GET",
  });
}

export async function getDeletedBillsApi(
  params: { page?: number; limit?: number } = {},
): Promise<BillHistoryResponse> {
  const qs = buildQuery(params as Record<string, unknown>);
  return apiRequest<BillHistoryResponse>(`/bills/deleted${qs}`, {
    method: "GET",
  });
}

export async function getBillsApi(
  params: ListBillsParams = {},
): Promise<ListBillsResponse> {
  const qs = buildQuery(params as Record<string, unknown>);
  return apiRequest<ListBillsResponse>(`/bills${qs}`, { method: "GET" });
}

export async function getBillByIdApi(id: string): Promise<BackendBill> {
  const data = await apiRequest<{ bill: BackendBill }>(
    `/bills/${encodeURIComponent(id)}`,
    { method: "GET" },
  );
  return data.bill;
}

export async function createBillApi(
  payload: CreateBillPayload,
): Promise<BackendBill> {
  const data = await apiRequest<{ bill: BackendBill }>("/bills", {
    method: "POST",
    body: payload,
  });
  return data.bill;
}

export async function updateBillApi(
  id: string,
  payload: UpdateBillPayload,
): Promise<BackendBill> {
  const data = await apiRequest<{ bill: BackendBill }>(
    `/bills/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: payload,
    },
  );
  return data.bill;
}

export async function deleteBillApi(id: string): Promise<void> {
  await apiRequest<null>(`/bills/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function payBillApi(
  id: string,
  payload: PayBillPayload = {},
): Promise<PayBillResponse> {
  return apiRequest<PayBillResponse>(
    `/bills/${encodeURIComponent(id)}/pay`,
    {
      method: "POST",
      body: payload,
      headers: payload.idempotencyKey
        ? { "Idempotency-Key": payload.idempotencyKey }
        : undefined,
    },
  );
}

export async function pauseSubscriptionApi(id: string): Promise<BackendBill> {
  const data = await apiRequest<{ bill: BackendBill }>(
    `/bills/${encodeURIComponent(id)}/pause`,
    { method: "POST" },
  );
  return data.bill;
}

export async function resumeSubscriptionApi(id: string): Promise<BackendBill> {
  const data = await apiRequest<{ bill: BackendBill }>(
    `/bills/${encodeURIComponent(id)}/resume`,
    { method: "POST" },
  );
  return data.bill;
}

export async function cancelSubscriptionApi(
  id: string,
  reason?: string | null,
): Promise<BackendBill> {
  const data = await apiRequest<{ bill: BackendBill }>(
    `/bills/${encodeURIComponent(id)}/cancel`,
    { method: "POST", body: reason ? { reason } : {} },
  );
  return data.bill;
}

export async function restoreBillApi(id: string): Promise<BackendBill> {
  const data = await apiRequest<{ bill: BackendBill }>(
    `/bills/${encodeURIComponent(id)}/restore`,
    { method: "POST" },
  );
  return data.bill;
}

export async function snoozeBillApi(
  id: string,
  snoozeDays = 1,
): Promise<BackendBill> {
  const data = await apiRequest<{ bill: BackendBill }>(
    `/bills/${encodeURIComponent(id)}/snooze`,
    { method: "POST", body: { snoozeDays } },
  );
  return data.bill;
}

export async function undoBillPaymentApi(
  id: string,
): Promise<{ bill: BackendBill; undone: boolean }> {
  return apiRequest<{ bill: BackendBill; undone: boolean }>(
    `/bills/${encodeURIComponent(id)}/undo-payment`,
    { method: "POST" },
  );
}
