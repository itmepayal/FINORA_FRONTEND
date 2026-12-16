import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { apiRequest } from "../apiClient";
import type {
  SyncCheckpointResponse,
  SyncExportResponse,
  SyncPullResponse,
  SyncStatusResponse,
} from "./sync.types";

const DEVICE_ID_STORAGE_KEY = "finora_push_device_id";

export async function getSyncDeviceId(): Promise<string> {
  try {
    const existing = await SecureStore.getItemAsync(DEVICE_ID_STORAGE_KEY);
    if (existing && existing.trim()) {
      return existing;
    }
  } catch {}

  const generated = `${Platform.OS}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;

  try {
    await SecureStore.setItemAsync(DEVICE_ID_STORAGE_KEY, generated);
  } catch {}
  return generated;
}

export async function getSyncStatus(
  deviceId?: string,
): Promise<SyncStatusResponse> {
  const qs = deviceId ? `?deviceId=${encodeURIComponent(deviceId)}` : "";
  return apiRequest<SyncStatusResponse>(`/sync/status${qs}`);
}

export async function pullSyncData(params: {
  deviceId: string;
  since?: string;
  limit?: number;
}): Promise<SyncPullResponse> {
  const search = new URLSearchParams();
  search.set("deviceId", params.deviceId);
  if (params.since) search.set("since", params.since);
  if (params.limit) search.set("limit", String(params.limit));
  return apiRequest<SyncPullResponse>(`/sync/pull?${search.toString()}`);
}

export async function saveSyncCheckpoint(payload: {
  deviceId: string;
  syncedAt?: string;
}): Promise<SyncCheckpointResponse> {
  return apiRequest<SyncCheckpointResponse>("/sync/checkpoint", {
    method: "POST",
    body: payload,
  });
}

export async function exportBackup(): Promise<SyncExportResponse> {
  return apiRequest<SyncExportResponse>("/sync/export");
}
