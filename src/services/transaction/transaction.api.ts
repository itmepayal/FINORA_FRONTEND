import { apiRequest, apiRequestEnvelope } from "../apiClient";
import type {
  BackendAccountRef,
  BackendCategoryRef,
  BackendTransaction,
  CreateTransactionPayload,
  TransactionListQuery,
  TransactionPagination,
  TransactionSummary,
  UpdateTransactionPayload,
} from "./transaction.types";

function buildQueryString(params: Record<string, string | number | undefined>): string {
  const entries = Object.entries(params).filter(
    ([, value]) => value !== undefined && value !== "",
  );
  if (entries.length === 0) return "";
  const search = entries
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join("&");
  return `?${search}`;
}

export async function getTransactionSummaryApi(params?: {
  startDate?: string;
  endDate?: string;
}): Promise<TransactionSummary> {
  const qs = buildQueryString({
    startDate: params?.startDate,
    endDate: params?.endDate,
  });
  return apiRequest<TransactionSummary>(`/transactions/summary${qs}`, {
    method: "GET",
  });
}

export async function getTransactionsApi(
  query: TransactionListQuery = {},
): Promise<{ items: BackendTransaction[]; pagination: TransactionPagination }> {
  const qs = buildQueryString({
    page: query.page,
    limit: query.limit,
    type: query.type,
    categoryId: query.categoryId,
    accountId: query.accountId,
    startDate: query.startDate,
    endDate: query.endDate,
    search: query.search,
    sortOrder: query.sortOrder,
  });

  const envelope = await apiRequestEnvelope<BackendTransaction[]>(`/transactions${qs}`, {
    method: "GET",
  });

  const items = Array.isArray(envelope.data) ? envelope.data : [];
  const pagination: TransactionPagination = envelope.meta?.pagination ?? {
    page: query.page ?? 1,
    limit: query.limit ?? 20,
    total: items.length,
    totalPages: items.length > 0 ? 1 : 0,
    hasNextPage: false,
    hasPreviousPage: false,
  };

  return { items, pagination };
}

export async function getTransactionByIdApi(id: string): Promise<BackendTransaction> {
  const data = await apiRequest<{ transaction: BackendTransaction }>(
    `/transactions/${encodeURIComponent(id)}`,
    { method: "GET" },
  );
  return data.transaction;
}

export async function createTransactionApi(
  payload: CreateTransactionPayload,
): Promise<BackendTransaction> {
  const data = await apiRequest<{ transaction: BackendTransaction }>("/transactions", {
    method: "POST",
    body: payload,
    headers: payload.idempotencyKey
      ? { "Idempotency-Key": payload.idempotencyKey }
      : undefined,
  });
  return data.transaction;
}

export async function updateTransactionApi(
  id: string,
  payload: UpdateTransactionPayload,
): Promise<BackendTransaction> {
  const data = await apiRequest<{ transaction: BackendTransaction }>(
    `/transactions/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: payload,
    },
  );
  return data.transaction;
}

export async function deleteTransactionApi(id: string): Promise<void> {
  await apiRequest<null>(`/transactions/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function getCategoriesApi(kind?: string): Promise<BackendCategoryRef[]> {
  const qs = buildQueryString({ kind });
  const data = await apiRequest<{ categories: BackendCategoryRef[] }>(`/categories${qs}`, {
    method: "GET",
  });
  return data.categories ?? [];
}

export async function createCategoryApi(payload: {
  name: string;
  icon?: string;
  kind?: "expense" | "income" | "transfer" | "all";
}): Promise<BackendCategoryRef> {
  const data = await apiRequest<{ category: BackendCategoryRef }>("/categories", {
    method: "POST",
    body: payload,
  });
  return data.category;
}

export async function getAccountsApi(): Promise<{
  accounts: BackendAccountRef[];
  totalBalance: number;
}> {
  return apiRequest<{ accounts: BackendAccountRef[]; totalBalance: number }>("/accounts", {
    method: "GET",
  });
}
