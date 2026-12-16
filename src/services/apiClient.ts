import { Platform } from "react-native";
import Constants from "expo-constants";
import {
  clearAuthSession,
  getAuthSession,
  getRefreshToken,
  saveAuthTokens,
  type CachedAuthUser,
} from "../features/auth/services/authSession.service";

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown[];

  constructor(
    status: number,
    message: string,
    code = "API_ERROR",
    details: unknown[] = [],
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getApiBaseUrl(): string {
  const configured =
    process.env.EXPO_PUBLIC_API_URL || process.env.EXPO_PUBLIC_AUTH_API_URL;
  if (configured && configured.trim()) {
    const trimmed = configured.trim().replace(/\/$/, "");
    return trimmed.endsWith("/api/v1") ? trimmed : `${trimmed}/api/v1`;
  }

  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const devHost = hostUri.split(":")[0];
    if (devHost && devHost !== "localhost" && devHost !== "127.0.0.1") {
      return `http://${devHost}:8000/api/v1`;
    }
  }

  const host = Platform.OS === "android" ? "10.0.2.2" : "localhost";
  return `http://${host}:8000/api/v1`;
}

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data?: T;
  meta?: {
    pagination?: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
      hasNextPage: boolean;
      hasPreviousPage: boolean;
    };
    [key: string]: unknown;
  };
  error?: {
    code?: string;
    details?: unknown[];
  };
}

let refreshPromise: Promise<string | null> | null = null;

export async function attemptTokenRefresh(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const refreshToken = await getRefreshToken();
    if (!refreshToken) return null;

    try {
      const response = await fetch(`${getApiBaseUrl()}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });

      if (!response.ok) {
        await clearAuthSession();
        return null;
      }

      const payload = (await response.json()) as ApiEnvelope<{
        user?: CachedAuthUser;
        tokens?: { accessToken: string; refreshToken?: string };
      }>;

      const accessToken = payload.data?.tokens?.accessToken;
      if (!accessToken) {
        await clearAuthSession();
        return null;
      }

      await saveAuthTokens({
        accessToken,
        refreshToken: payload.data?.tokens?.refreshToken,
        user: payload.data?.user,
      });

      return accessToken;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

async function sendMultipartWithXhr<T>(
  url: string,
  method: string,
  headers: Record<string, string>,
  formData: FormData,
): Promise<{ status: number; payload: ApiEnvelope<T> | null }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url, true);

    for (const [key, value] of Object.entries(headers)) {
      if (key.toLowerCase() === "content-type") continue;
      xhr.setRequestHeader(key, value);
    }

    xhr.onload = () => {
      let payload: ApiEnvelope<T> | null = null;
      if (xhr.responseText) {
        try {
          payload = JSON.parse(xhr.responseText) as ApiEnvelope<T>;
        } catch {
          payload = null;
        }
      }
      resolve({ status: xhr.status, payload });
    };

    xhr.onerror = () => {
      reject(new Error("Network request failed"));
    };

    xhr.ontimeout = () => {
      reject(new Error("Request timed out"));
    };

    xhr.onabort = () => {
      reject(new Error("Request aborted"));
    };

    // React Native's XMLHttpRequest passes FormData directly to RCTNetworking,
    // which supports { uri, name, type } parts (unlike Expo SDK's expo/fetch).
    xhr.send(formData as unknown as XMLHttpRequestBodyInit);
  });
}

export async function apiRequestEnvelope<T>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
    body?: unknown;
    headers?: Record<string, string>;
    auth?: boolean;
    retryOnUnauthorized?: boolean;
  } = {},
): Promise<ApiEnvelope<T>> {
  const {
    method = "GET",
    body,
    headers: extraHeaders,
    auth = true,
    retryOnUnauthorized = true,
  } = options;

  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  const headers: Record<string, string> = isFormData
    ? { ...(extraHeaders ?? {}) }
    : { "Content-Type": "application/json", ...(extraHeaders ?? {}) };

  if (auth) {
    const session = await getAuthSession();
    if (session.status === "authenticated") {
      headers.Authorization = `Bearer ${session.token}`;
    } else if (retryOnUnauthorized) {
      const hasRefresh = await getRefreshToken();
      if (hasRefresh) {
        const refreshedToken = await attemptTokenRefresh();
        if (refreshedToken) {
          headers.Authorization = `Bearer ${refreshedToken}`;
        }
      }
    }
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${getApiBaseUrl()}${normalizedPath}`;

  let status: number;
  let payload: ApiEnvelope<T> | null = null;

  try {
    if (isFormData && Platform.OS !== "web" && typeof XMLHttpRequest !== "undefined") {
      const xhrResult = await sendMultipartWithXhr<T>(url, method, headers, body);
      status = xhrResult.status;
      payload = xhrResult.payload;
    } else {
      const response = await fetch(url, {
        method,
        headers,
        ...(body !== undefined
          ? { body: isFormData ? (body as BodyInit) : JSON.stringify(body) }
          : {}),
      });
      status = response.status;
      if (status !== 204) {
        payload = (await response
          .json()
          .catch(() => null)) as ApiEnvelope<T> | null;
      }
    }
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : String(err ?? "");
    const lower = rawMsg.toLowerCase();
    if (__DEV__) {
      console.warn(`[Finora API] Network failure for ${method} ${url}: ${rawMsg}`);
    }
    if (lower.includes("cleartext") || lower.includes("unknownserviceexception")) {
      throw new ApiClientError(
        0,
        "Android blocked the unencrypted HTTP connection to the server. Use an HTTPS backend URL or rebuild the development/preview APK.",
        "CLEARTEXT_BLOCKED",
      );
    }
    if (lower.includes("timeout") || lower.includes("abort")) {
      throw new ApiClientError(
        0,
        "Request timed out. Please check your connection and try again.",
        "NETWORK_TIMEOUT",
      );
    }
    throw new ApiClientError(
      0,
      "Unable to reach the Finora server. Check your internet connection and verify the backend is running.",
      "NETWORK_ERROR",
    );
  }

  if (status === 401 && auth && retryOnUnauthorized) {
    const newAccessToken = await attemptTokenRefresh();
    if (newAccessToken) {
      return apiRequestEnvelope<T>(path, {
        method,
        body,
        headers: extraHeaders,
        auth,
        retryOnUnauthorized: false,
      });
    }
  }

  if (status === 204) {
    return { success: true, message: "No Content" };
  }

  if (status < 200 || status >= 300) {
    throw new ApiClientError(
      status,
      payload?.message || `Request failed with status ${status}`,
      payload?.error?.code || "API_ERROR",
      payload?.error?.details || [],
    );
  }

  return payload ?? { success: true, message: "OK" };
}

export async function apiRequest<T>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
    body?: unknown;
    headers?: Record<string, string>;
    auth?: boolean;
    retryOnUnauthorized?: boolean;
  } = {},
): Promise<T> {
  const payload = await apiRequestEnvelope<T>(path, options);
  return (payload.data !== undefined ? payload.data : payload) as T;
}
