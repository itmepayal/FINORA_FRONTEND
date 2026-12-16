import { apiRequest } from "../apiClient";

export interface BackendNotification {
  _id: string;
  id?: string;
  userId: string;
  title: string;
  body: string;
  route: string;
  readAt: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface NotificationPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface ListNotificationsResponse {
  items: BackendNotification[];
  unreadCount: number;
  pagination: NotificationPagination;
}

export interface NotificationDeviceRecord {
  deviceId: string;
  provider: "fcm" | "expo";
  platform: "android" | "ios" | "web";
  appVersion: string | null;
  isActive: boolean;
  lastActiveAt: string;
  createdAt?: string;
}

export interface RegisterNotificationDevicePayload {
  deviceId: string;
  pushToken: string;
  provider: "fcm" | "expo";
  platform: "android" | "ios" | "web";
  appVersion?: string;
}

export async function getNotificationsApi(params?: {
  page?: number;
  limit?: number;
  unreadOnly?: boolean;
}): Promise<ListNotificationsResponse> {
  const search = new URLSearchParams();
  if (params?.page) search.set("page", String(params.page));
  if (params?.limit) search.set("limit", String(params.limit));
  if (params?.unreadOnly) search.set("unreadOnly", "true");
  const qs = search.toString();
  return apiRequest<ListNotificationsResponse>(
    `/notifications${qs ? `?${qs}` : ""}`,
  );
}

export async function getUnreadNotificationCountApi(): Promise<{
  unreadCount: number;
}> {
  return apiRequest<{ unreadCount: number }>("/notifications/unread-count");
}

export async function getNotificationByIdApi(id: string): Promise<{
  notification: BackendNotification;
}> {
  return apiRequest<{ notification: BackendNotification }>(
    `/notifications/${encodeURIComponent(id)}`,
  );
}

export async function markNotificationReadApi(id: string): Promise<{
  notification: BackendNotification;
}> {
  return apiRequest<{ notification: BackendNotification }>(
    `/notifications/${encodeURIComponent(id)}/read`,
    { method: "PATCH" },
  );
}

export async function markAllNotificationsReadApi(): Promise<{
  modifiedCount: number;
}> {
  return apiRequest<{ modifiedCount: number }>("/notifications/read-all", {
    method: "PATCH",
  });
}

export async function deleteNotificationApi(id: string): Promise<{
  deletedId: string;
}> {
  return apiRequest<{ deletedId: string }>(
    `/notifications/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );
}

export async function getNotificationPreferencesApi(): Promise<{
  notifications: boolean;
}> {
  return apiRequest<{ notifications: boolean }>("/notifications/preferences");
}

export async function updateNotificationPreferencesApi(
  notifications: boolean,
): Promise<{ notifications: boolean }> {
  return apiRequest<{ notifications: boolean }>("/notifications/preferences", {
    method: "PATCH",
    body: { notifications },
  });
}

export async function registerNotificationDeviceApi(
  payload: RegisterNotificationDevicePayload,
): Promise<{ device: NotificationDeviceRecord }> {
  return apiRequest<{ device: NotificationDeviceRecord }>(
    "/notifications/devices",
    {
      method: "POST",
      body: payload,
    },
  );
}

export async function listNotificationDevicesApi(): Promise<{
  devices: NotificationDeviceRecord[];
}> {
  return apiRequest<{ devices: NotificationDeviceRecord[] }>(
    "/notifications/devices",
  );
}

export async function removeNotificationDeviceApi(deviceId: string): Promise<{
  removedDeviceId: string;
}> {
  return apiRequest<{ removedDeviceId: string }>(
    `/notifications/devices/${encodeURIComponent(deviceId)}`,
    { method: "DELETE" },
  );
}

export async function sendTestNotificationApi(payload?: {
  title?: string;
  body?: string;
  route?: string;
}): Promise<{
  notificationId?: string;
  outboxId?: string;
  sentCount?: number;
  failedCount?: number;
  noActiveDevices?: boolean;
}> {
  return apiRequest("/notifications/test", {
    method: "POST",
    body: payload ?? {},
  });
}
