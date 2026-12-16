import { apiRequest } from "../apiClient";
import type {
  AuditResourceType,
  BackendUserPreferences,
  ListAuditLogsResponse,
  UpdatePreferencesPayload,
} from "./settings.types";

export async function getPreferences(): Promise<{
  preferences: BackendUserPreferences;
}> {
  return apiRequest("/settings/preferences");
}

export async function updatePreferences(
  payload: UpdatePreferencesPayload,
): Promise<{ preferences: BackendUserPreferences }> {
  return apiRequest("/settings/preferences", {
    method: "PATCH",
    body: payload,
  });
}

export async function getAuditLogs(params?: {
  page?: number;
  limit?: number;
  resourceType?: AuditResourceType;
  action?: string;
}): Promise<ListAuditLogsResponse> {
  const search = new URLSearchParams();
  if (params?.page) search.set("page", String(params.page));
  if (params?.limit) search.set("limit", String(params.limit));
  if (params?.resourceType) search.set("resourceType", params.resourceType);
  if (params?.action) search.set("action", params.action);
  const qs = search.toString();
  return apiRequest<ListAuditLogsResponse>(
    `/settings/audit-logs${qs ? `?${qs}` : ""}`,
  );
}
