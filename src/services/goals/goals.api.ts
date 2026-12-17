import { apiRequest } from "../apiClient";
import type {
  BackendGoal,
  ContributeGoalPayload,
  ContributeGoalResponse,
  CreateGoalPayload,
  GoalContributionsResponse,
  GoalDetailResponse,
  GoalProgressResponse,
  ListGoalsParams,
  ListGoalsResponse,
  UpdateGoalPayload,
  UpdateGoalStatusPayload,
} from "./goals.types";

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

export async function getGoalsApi(
  params: ListGoalsParams = {},
): Promise<ListGoalsResponse> {
  const qs = buildQuery({
    tzOffsetMinutes: -new Date().getTimezoneOffset(),
    ...(params as Record<string, unknown>),
  });
  return apiRequest<ListGoalsResponse>(`/goals${qs}`, { method: "GET" });
}

export async function createGoalApi(
  payload: CreateGoalPayload,
): Promise<BackendGoal> {
  const data = await apiRequest<{ goal: BackendGoal }>("/goals", {
    method: "POST",
    body: payload,
  });
  return data.goal;
}

export async function getGoalByIdApi(
  id: string,
): Promise<GoalDetailResponse> {
  return apiRequest<GoalDetailResponse>(`/goals/${encodeURIComponent(id)}`, {
    method: "GET",
  });
}

export async function updateGoalApi(
  id: string,
  payload: UpdateGoalPayload,
): Promise<BackendGoal> {
  const data = await apiRequest<{ goal: BackendGoal }>(
    `/goals/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: payload,
    },
  );
  return data.goal;
}

export async function deleteGoalApi(id: string): Promise<void> {
  await apiRequest<null>(`/goals/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function createGoalContributionApi(
  id: string,
  payload: ContributeGoalPayload,
): Promise<ContributeGoalResponse> {
  return apiRequest<ContributeGoalResponse>(
    `/goals/${encodeURIComponent(id)}/contributions`,
    {
      method: "POST",
      body: payload,
      headers: payload.idempotencyKey
        ? { "Idempotency-Key": payload.idempotencyKey }
        : undefined,
    },
  );
}

export async function deleteGoalContributionApi(
  goalId: string,
  contributionId: string,
): Promise<{ goal: BackendGoal; deletedContributionId: string }> {
  return apiRequest<{ goal: BackendGoal; deletedContributionId: string }>(
    `/goals/${encodeURIComponent(goalId)}/contributions/${encodeURIComponent(contributionId)}`,
    { method: "DELETE" },
  );
}

export async function getGoalContributionsApi(
  id: string,
  params: { page?: number; limit?: number; direction?: "allocate" | "release" } = {},
): Promise<GoalContributionsResponse> {
  const qs = buildQuery(params as Record<string, unknown>);
  return apiRequest<GoalContributionsResponse>(
    `/goals/${encodeURIComponent(id)}/contributions${qs}`,
    { method: "GET" },
  );
}

export async function getGoalProgressApi(
  id: string,
): Promise<GoalProgressResponse> {
  return apiRequest<GoalProgressResponse>(
    `/goals/${encodeURIComponent(id)}/progress`,
    { method: "GET" },
  );
}

export async function updateGoalStatusApi(
  id: string,
  payload: UpdateGoalStatusPayload,
): Promise<BackendGoal> {
  const data = await apiRequest<{ goal: BackendGoal }>(
    `/goals/${encodeURIComponent(id)}/status`,
    {
      method: "PATCH",
      body: payload,
    },
  );
  return data.goal;
}
