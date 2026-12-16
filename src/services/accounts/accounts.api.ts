import { apiRequest } from "../apiClient";
import type {
  AccountsSummaryResponse,
  BackendAccount,
  CreateAccountPayload,
  TransferFundsPayload,
  TransferFundsResponse,
  UpdateAccountPayload,
} from "./accounts.types";

export async function getAccountsApi(includeArchived = false): Promise<{
  accounts: BackendAccount[];
  totalBalance: number;
}> {
  const qs = includeArchived ? "?includeArchived=true" : "";
  const data = await apiRequest<{ accounts: BackendAccount[]; totalBalance: number }>(
    `/accounts${qs}`,
    { method: "GET" },
  );
  return {
    accounts: data.accounts ?? [],
    totalBalance: typeof data.totalBalance === "number" ? data.totalBalance : 0,
  };
}

export async function getAccountsSummaryApi(
  includeArchived = false,
): Promise<AccountsSummaryResponse> {
  const qs = includeArchived ? "?includeArchived=true" : "";
  return apiRequest<AccountsSummaryResponse>(`/accounts/summary${qs}`, {
    method: "GET",
  });
}

export async function createAccountApi(
  payload: CreateAccountPayload,
): Promise<BackendAccount> {
  const data = await apiRequest<{ account: BackendAccount }>("/accounts", {
    method: "POST",
    body: payload,
  });
  return data.account;
}

export async function updateAccountApi(
  id: string,
  payload: UpdateAccountPayload,
): Promise<BackendAccount> {
  const data = await apiRequest<{ account: BackendAccount }>(
    `/accounts/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: payload,
    },
  );
  return data.account;
}

export async function deleteAccountApi(id: string): Promise<void> {
  await apiRequest<null>(`/accounts/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function transferFundsApi(
  payload: TransferFundsPayload,
): Promise<TransferFundsResponse> {
  if (payload.idempotencyKey) {
    return apiRequest<TransferFundsResponse>("/transfers", {
      method: "POST",
      headers: { "Idempotency-Key": payload.idempotencyKey },
      body: {
        fromAccountId: payload.fromAccountId,
        toAccountId: payload.toAccountId,
        amount: payload.amount,
        ...(payload.occurredAt ? { date: payload.occurredAt } : {}),
        ...(payload.note ? { note: payload.note } : {}),
      },
    });
  }
  return apiRequest<TransferFundsResponse>("/accounts/transfer", {
    method: "POST",
    body: payload,
  });
}
