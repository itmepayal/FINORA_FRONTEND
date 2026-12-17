import { Platform } from "react-native";
import {
  clearAuthSession,
  getRefreshToken,
  saveAuthTokens,
  setCachedUser,
  type CachedAuthUser,
} from "../features/auth/services/authSession.service";
import { useLanguageStore, type SupportedLanguage } from "../i18n";
import { useTransactions } from "../store/transactions";
import { apiRequest } from "./apiClient";
import { unregisterCurrentDeviceAsync } from "./notifications/pushNotifications.service";
import { useWealthStore } from "../store/wealth/wealth.store";
import { useSplitsStore } from "../store/splits/splits.store";
import { useAttachmentStore } from "../store/attachments/attachments.store";
import { useAnalyticsStore } from "../store/analytics/analytics.store";
import { useDashboardStore } from "../store/dashboard/dashboard.store";
import { useBillsStore } from "../store/bills/bills.store";
import { useBudgetStore } from "../store/budgets/budget.store";
import { useGoalsStore } from "../store/goals/goals.store";
import { useSyncStore } from "../store/sync/sync.store";
import { useSettingsStore } from "../store/settings/settings.store";
import { useAccountsStore } from "../store/accounts/accounts.store";
import { useTransactionStore } from "../store/transaction/transaction.store";

export interface AuthResponseData {
  user: CachedAuthUser;
  preferences?: {
    notifications?: boolean;
    upiTracking?: boolean;
    appLock?: boolean;
    hideBalance?: boolean;
    cloudBackup?: boolean;
    currency?: string;
    language?: SupportedLanguage;
  };
  tokens: {
    accessToken: string;
    refreshToken: string;
    accessExpiresIn: string;
    refreshExpiresIn: string;
  };
}

export interface UserProfileResponse {
  user: CachedAuthUser;
  preferences: {
    notifications: boolean;
    upiTracking: boolean;
    appLock: boolean;
    hideBalance: boolean;
    cloudBackup: boolean;
    currency: string;
    language?: SupportedLanguage;
  };
}

export interface ActiveSessionItem {
  _id: string;
  deviceId?: string | null;
  expiresAt: string;
  createdAt: string;
}

function syncPreferencesToStores(prefs?: AuthResponseData["preferences"]) {
  if (!prefs) return;
  if (prefs.language === "en" || prefs.language === "hi") {
    void useLanguageStore.getState().setLanguage(prefs.language);
  }
  const store = useTransactions.getState();
  if (typeof prefs.notifications === "boolean") store.setPreference("notifications", prefs.notifications);
  if (typeof prefs.upiTracking === "boolean") store.setPreference("upiTracking", prefs.upiTracking);
  if (typeof prefs.hideBalance === "boolean") store.setPreference("hideBalance", prefs.hideBalance);
  if (typeof prefs.cloudBackup === "boolean") store.setPreference("cloudBackup", prefs.cloudBackup);
}

async function applyAuthResponse(data: AuthResponseData): Promise<AuthResponseData> {
  await saveAuthTokens({
    accessToken: data.tokens.accessToken,
    refreshToken: data.tokens.refreshToken,
    user: data.user,
  });
  if (typeof data.user?.openingBalance === "number") {
    useTransactions.getState().setOpeningBalance(data.user.openingBalance);
  }
  syncPreferencesToStores(data.preferences);
  return data;
}

export async function loginWithEmail(email: string, password: string): Promise<AuthResponseData> {
  const data = await apiRequest<AuthResponseData>("/auth/login", {
    method: "POST",
    auth: false,
    body: { email, password },
  });
  return applyAuthResponse(data);
}

export async function loginWithGoogleToken(
  idToken: string,
  deviceId?: string,
): Promise<AuthResponseData> {
  const data = await apiRequest<AuthResponseData>("/auth/google", {
    method: "POST",
    auth: false,
    body: { idToken, ...(deviceId ? { deviceId } : {}) },
  });
  return applyAuthResponse(data);
}

export async function registerWithEmail(params: {
  name: string;
  email: string;
  password: string;
  confirmPassword?: string;
}): Promise<AuthResponseData> {
  const data = await apiRequest<AuthResponseData>("/auth/register", {
    method: "POST",
    auth: false,
    body: params,
  });
  return applyAuthResponse(data);
}

export async function fetchMyProfile(): Promise<UserProfileResponse> {
  const data = await apiRequest<UserProfileResponse>("/users/me", { method: "GET" });
  if (data.user) {
    await setCachedUser(data.user);
    if (typeof data.user.openingBalance === "number") {
      useTransactions.getState().setOpeningBalance(data.user.openingBalance);
    }
  }
  syncPreferencesToStores(data.preferences);
  return data;
}

export async function updateMyProfile(payload: {
  name?: string;
  displayName?: string;
  openingBalance?: number;
  preferences?: Partial<UserProfileResponse["preferences"]>;
}): Promise<UserProfileResponse> {
  const data = await apiRequest<UserProfileResponse>("/users/me", {
    method: "PATCH",
    body: payload,
  });
  if (data.user) {
    await setCachedUser(data.user);
    if (typeof data.user.openingBalance === "number") {
      useTransactions.getState().setOpeningBalance(data.user.openingBalance);
    }
  }
  syncPreferencesToStores(data.preferences);
  return data;
}

export interface AvatarUploadInput {
  uri: string;
  name?: string | null;
  mimeType?: string | null;
  type?: string | null;
  size?: number | null;
  webFile?: Blob;
}

const ALLOWED_AVATAR_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

export function resolveAvatarMimeType(
  mimeType?: string | null,
  name?: string | null,
  uri?: string | null,
): string | null {
  const normalized = mimeType?.trim().toLowerCase();
  if (normalized === "image/jpg") return "image/jpeg";
  if (normalized && ALLOWED_AVATAR_MIMES.has(normalized)) return normalized;

  const target = (name || uri || "").split(/[?#]/)[0].toLowerCase();
  if (target.endsWith(".jpg") || target.endsWith(".jpeg")) return "image/jpeg";
  if (target.endsWith(".png")) return "image/png";
  if (target.endsWith(".webp")) return "image/webp";
  return null;
}

export function buildAvatarFormData(file: AvatarUploadInput): FormData {
  if (!file.uri || !file.uri.trim()) {
    throw new Error("Please select an image file.");
  }

  const resolvedMime = resolveAvatarMimeType(
    file.mimeType ?? file.type,
    file.name,
    file.uri,
  );
  if (!resolvedMime) {
    throw new Error("Please select a JPEG, PNG, or WebP image.");
  }

  if (typeof file.size === "number" && file.size > MAX_AVATAR_BYTES) {
    throw new Error("Image size must not exceed 5 MB.");
  }

  const ext = resolvedMime === "image/png" ? "png" : resolvedMime === "image/webp" ? "webp" : "jpg";
  const resolvedName = (file.name && file.name.trim()) || `avatar.${ext}`;
  const formData = new FormData();

  if (Platform.OS === "web" && file.webFile) {
    formData.append("file", file.webFile, resolvedName);
    return formData;
  }

  // React Native's fetch FormData implementation recognizes this descriptor
  // and streams the local URI. Expo File/Blob instances are not supported
  // consistently by Android's native FormData bridge.
  const nativeFile = {
    uri: file.uri,
    name: resolvedName,
    type: resolvedMime,
  };
  formData.append("file", nativeFile as unknown as Blob);
  return formData;
}

export async function uploadMyAvatar(file: AvatarUploadInput): Promise<CachedAuthUser> {
  const formData = buildAvatarFormData(file);

  const data = await apiRequest<{ user: CachedAuthUser }>("/users/me/avatar", {
    method: "POST",
    body: formData,
  });
  if (data.user) {
    await setCachedUser(data.user);
  }
  return data.user;
}

function resetAllUserStores(): void {
  useWealthStore.getState().reset();
  useSplitsStore.getState().reset();
  useAttachmentStore.getState().reset();
  useAnalyticsStore.getState().reset();
  useDashboardStore.getState().resetStore();
  useBillsStore.getState().resetStore();
  useBudgetStore.getState().resetStore();
  useGoalsStore.getState().resetStore();
  useSyncStore.getState().resetSyncState();
  useSettingsStore.getState().resetSettingsState();
  useAccountsStore.getState().resetStore();
  useTransactionStore.getState().resetStore();
}

export async function deleteMyAccount(): Promise<void> {
  await unregisterCurrentDeviceAsync().catch(() => {});
  await apiRequest<null>("/users/me", { method: "DELETE" });
  resetAllUserStores();
  await clearAuthSession();
}

export async function logoutCurrentSession(): Promise<void> {
  const refreshToken = await getRefreshToken();
  try {
    await unregisterCurrentDeviceAsync().catch(() => {});
    await apiRequest<null>("/auth/logout", {
      method: "POST",
      body: refreshToken ? { refreshToken } : {},
    });
  } finally {
    resetAllUserStores();
    await clearAuthSession();
  }
}

export async function logoutAllSessions(): Promise<void> {
  try {
    await unregisterCurrentDeviceAsync().catch(() => {});
    await apiRequest<null>("/auth/logout-all", { method: "POST" });
  } finally {
    resetAllUserStores();
    await clearAuthSession();
  }
}

export async function fetchActiveSessions(): Promise<ActiveSessionItem[]> {
  const data = await apiRequest<{ sessions: ActiveSessionItem[] }>("/auth/sessions", {
    method: "GET",
  });
  return data.sessions || [];
}

export async function revokeSessionById(sessionId: string): Promise<void> {
  await apiRequest<null>(`/auth/sessions/${encodeURIComponent(sessionId)}`, {
    method: "DELETE",
  });
}

export async function changePassword(
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  await apiRequest<null>("/auth/change-password", {
    method: "POST",
    body: { currentPassword, newPassword },
  });
}
