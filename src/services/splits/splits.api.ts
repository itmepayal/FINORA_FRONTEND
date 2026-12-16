import { apiRequest } from "../apiClient";
import type {
  BackendGroupExpense,
  BackendGroupSettlement,
  BackendSharedExpense,
  BackendSplitActivity,
  BackendSplitGroup,
  BackendSplitShare,
  CreateGroupExpensePayload,
  CreateGroupPayload,
  CreateGroupSettlementPayload,
  CreateSplitPayload,
  GroupLedgerBalances,
  GroupPagination,
  GroupParticipantBalance,
  GroupReportResponse,
  ListSplitsResponse,
  SettleSplitSharePayload,
  SplitDirection,
  SplitGroupStatus,
  SplitSettlementStatus,
  SuggestedSettlement,
  UpdateGroupExpensePayload,
  UpdateGroupPayload,
  UpdateSplitPayload,
} from "./splits.types";

export async function getSplits(params?: {
  page?: number;
  limit?: number;
  status?: "all" | "unsettled" | "settled";
  direction?: "all" | SplitDirection;
}): Promise<ListSplitsResponse> {
  const search = new URLSearchParams();
  if (params?.page) search.set("page", String(params.page));
  if (params?.limit) search.set("limit", String(params.limit));
  if (params?.status) search.set("status", params.status);
  if (params?.direction) search.set("direction", params.direction);
  const qs = search.toString();
  return apiRequest<ListSplitsResponse>(`/splits${qs ? `?${qs}` : ""}`);
}

export async function getSplitById(id: string): Promise<{
  split: BackendSharedExpense;
}> {
  return apiRequest(`/splits/${encodeURIComponent(id)}`);
}

export async function createSplit(
  payload: CreateSplitPayload,
): Promise<{ split: BackendSharedExpense }> {
  return apiRequest("/splits", {
    method: "POST",
    body: payload,
  });
}

export async function updateSplit(
  id: string,
  payload: UpdateSplitPayload,
): Promise<{ split: BackendSharedExpense }> {
  return apiRequest(`/splits/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: payload,
  });
}

export async function deleteSplit(id: string): Promise<{ deletedId: string }> {
  return apiRequest(`/splits/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function settleSplitShare(
  id: string,
  shareId: string,
  payload: SettleSplitSharePayload = { settled: true },
): Promise<{ share: BackendSplitShare }> {
  return apiRequest(
    `/splits/${encodeURIComponent(id)}/shares/${encodeURIComponent(shareId)}/settle`,
    {
      method: "PATCH",
      body: payload,
      headers: payload.idempotencyKey
        ? { "Idempotency-Key": payload.idempotencyKey }
        : undefined,
    },
  );
}

// ============================================================================
// Split Groups, Participants, Expenses, Balances, Settlements & Reports
// ============================================================================

export async function createSplitGroup(
  payload: CreateGroupPayload,
): Promise<{ group: BackendSplitGroup; participants: GroupParticipantBalance[] }> {
  return apiRequest("/splits/groups", {
    method: "POST",
    body: payload,
  });
}

export async function getSplitGroups(params?: {
  page?: number;
  limit?: number;
  status?: SplitGroupStatus | "all";
}): Promise<{ groups: BackendSplitGroup[]; pagination: GroupPagination }> {
  const search = new URLSearchParams();
  if (params?.page) search.set("page", String(params.page));
  if (params?.limit) search.set("limit", String(params.limit));
  if (params?.status) search.set("status", params.status);
  const qs = search.toString();
  return apiRequest(`/splits/groups${qs ? `?${qs}` : ""}`);
}

export async function getSplitGroupDetails(groupId: string): Promise<{
  group: BackendSplitGroup;
  balances: GroupLedgerBalances;
  recentExpenses: BackendGroupExpense[];
  recentSettlements: BackendGroupSettlement[];
}> {
  return apiRequest(`/splits/groups/${encodeURIComponent(groupId)}`);
}

export async function updateSplitGroup(
  groupId: string,
  payload: UpdateGroupPayload,
): Promise<{ group: BackendSplitGroup }> {
  return apiRequest(`/splits/groups/${encodeURIComponent(groupId)}`, {
    method: "PATCH",
    body: payload,
  });
}

export async function archiveSplitGroup(
  groupId: string,
): Promise<{ group: BackendSplitGroup }> {
  return apiRequest(`/splits/groups/${encodeURIComponent(groupId)}`, {
    method: "DELETE",
  });
}

export async function getGroupParticipants(
  groupId: string,
): Promise<{ participants: GroupParticipantBalance[] }> {
  return apiRequest(
    `/splits/groups/${encodeURIComponent(groupId)}/participants`,
  );
}

export async function addGroupParticipants(
  groupId: string,
  payload: { userId?: string; userIds?: string[] },
): Promise<{ addedCount: number; participants: GroupParticipantBalance[] }> {
  return apiRequest(
    `/splits/groups/${encodeURIComponent(groupId)}/participants`,
    {
      method: "POST",
      body: payload,
    },
  );
}

export async function removeOrLeaveGroupParticipant(
  groupId: string,
  userId: string,
): Promise<{ participant: unknown }> {
  return apiRequest(
    `/splits/groups/${encodeURIComponent(groupId)}/participants/${encodeURIComponent(userId)}`,
    {
      method: "DELETE",
    },
  );
}

export async function createGroupExpense(
  groupId: string,
  payload: CreateGroupExpensePayload,
): Promise<{ expense: BackendGroupExpense; idempotentReplay: boolean }> {
  return apiRequest(
    `/splits/groups/${encodeURIComponent(groupId)}/expenses`,
    {
      method: "POST",
      body: payload,
      headers: payload.idempotencyKey
        ? { "Idempotency-Key": payload.idempotencyKey }
        : undefined,
    },
  );
}

export async function getGroupExpenses(
  groupId: string,
  params?: { page?: number; limit?: number; status?: "active" | "voided" | "all" },
): Promise<{ expenses: BackendGroupExpense[]; pagination: GroupPagination }> {
  const search = new URLSearchParams();
  if (params?.page) search.set("page", String(params.page));
  if (params?.limit) search.set("limit", String(params.limit));
  if (params?.status) search.set("status", params.status);
  const qs = search.toString();
  return apiRequest(
    `/splits/groups/${encodeURIComponent(groupId)}/expenses${qs ? `?${qs}` : ""}`,
  );
}

export async function getGroupExpenseById(
  expenseId: string,
): Promise<{ expense: BackendGroupExpense }> {
  return apiRequest(`/splits/expenses/${encodeURIComponent(expenseId)}`);
}

export async function updateGroupExpense(
  expenseId: string,
  payload: UpdateGroupExpensePayload,
): Promise<{ expense: BackendGroupExpense }> {
  return apiRequest(`/splits/expenses/${encodeURIComponent(expenseId)}`, {
    method: "PATCH",
    body: payload,
  });
}

export async function voidGroupExpense(
  expenseId: string,
): Promise<{ expense: BackendGroupExpense; alreadyVoided: boolean }> {
  return apiRequest(`/splits/expenses/${encodeURIComponent(expenseId)}`, {
    method: "DELETE",
  });
}

export async function getGroupBalances(
  groupId: string,
): Promise<GroupLedgerBalances> {
  return apiRequest(`/splits/groups/${encodeURIComponent(groupId)}/balances`);
}

export async function getGroupSummary(groupId: string): Promise<{
  group: BackendSplitGroup;
  totalGroupExpensesPaise: number;
  totalGroupExpenses: number;
  expenseCount: number;
  totalConfirmedSettlementsPaise: number;
  totalConfirmedSettlements: number;
  totalPendingSettlementsPaise: number;
  totalPendingSettlements: number;
  myBalance: GroupParticipantBalance | null;
  participantCount: number;
}> {
  return apiRequest(`/splits/groups/${encodeURIComponent(groupId)}/summary`);
}

export async function getGroupSimplifiedSettlements(groupId: string): Promise<{
  groupId: string;
  currency: string;
  suggestedSettlements: SuggestedSettlement[];
}> {
  return apiRequest(
    `/splits/groups/${encodeURIComponent(groupId)}/simplified-settlements`,
  );
}

export async function createGroupSettlement(
  groupId: string,
  payload: CreateGroupSettlementPayload,
): Promise<{ settlement: BackendGroupSettlement; idempotentReplay: boolean }> {
  return apiRequest(
    `/splits/groups/${encodeURIComponent(groupId)}/settlements`,
    {
      method: "POST",
      body: payload,
      headers: payload.idempotencyKey
        ? { "Idempotency-Key": payload.idempotencyKey }
        : undefined,
    },
  );
}

export async function getGroupSettlements(
  groupId: string,
  params?: {
    page?: number;
    limit?: number;
    status?: SplitSettlementStatus | "all";
  },
): Promise<{
  settlements: BackendGroupSettlement[];
  pagination: GroupPagination;
}> {
  const search = new URLSearchParams();
  if (params?.page) search.set("page", String(params.page));
  if (params?.limit) search.set("limit", String(params.limit));
  if (params?.status) search.set("status", params.status);
  const qs = search.toString();
  return apiRequest(
    `/splits/groups/${encodeURIComponent(groupId)}/settlements${qs ? `?${qs}` : ""}`,
  );
}

export async function getSettlementById(
  settlementId: string,
): Promise<{ settlement: BackendGroupSettlement }> {
  return apiRequest(`/splits/settlements/${encodeURIComponent(settlementId)}`);
}

export async function confirmGroupSettlement(
  settlementId: string,
): Promise<{ settlement: BackendGroupSettlement }> {
  return apiRequest(
    `/splits/settlements/${encodeURIComponent(settlementId)}/confirm`,
    { method: "PATCH" },
  );
}

export async function rejectGroupSettlement(
  settlementId: string,
  reason?: string,
): Promise<{ settlement: BackendGroupSettlement }> {
  return apiRequest(
    `/splits/settlements/${encodeURIComponent(settlementId)}/reject`,
    { method: "PATCH", body: reason ? { reason } : {} },
  );
}

export async function cancelGroupSettlement(
  settlementId: string,
): Promise<{ settlement: BackendGroupSettlement }> {
  return apiRequest(
    `/splits/settlements/${encodeURIComponent(settlementId)}/cancel`,
    { method: "PATCH" },
  );
}

export async function getGroupReports(
  groupId: string,
  month?: string,
): Promise<GroupReportResponse> {
  const qs = month ? `?month=${encodeURIComponent(month)}` : "";
  return apiRequest(
    `/splits/groups/${encodeURIComponent(groupId)}/reports${qs}`,
  );
}

export async function getGroupActivity(
  groupId: string,
  params?: { page?: number; limit?: number },
): Promise<{ activities: BackendSplitActivity[]; pagination: GroupPagination }> {
  const search = new URLSearchParams();
  if (params?.page) search.set("page", String(params.page));
  if (params?.limit) search.set("limit", String(params.limit));
  const qs = search.toString();
  return apiRequest(
    `/splits/groups/${encodeURIComponent(groupId)}/activity${qs ? `?${qs}` : ""}`,
  );
}
