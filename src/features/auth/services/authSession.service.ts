import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

export const SESSION_TOKEN_KEY = "finora-session-token-v1";
const SESSION_META_KEY = "finora-session-meta-v1";
const REFRESH_TOKEN_KEY = "finora-refresh-token-v1";
const CACHED_USER_KEY = "finora-cached-user-v1";

export type CachedAuthUser = {
  id: string;
  email: string;
  name?: string | null;
  displayName?: string | null;
  avatarUrl?: string | null;
  authProvider?: "local" | "google";
  isEmailVerified?: boolean;
  isActive?: boolean;
  openingBalance?: number;
  role?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type AuthSessionState =
  | { status: "authenticated"; token: string; expiresAt?: number }
  | { status: "unauthenticated"; reason: "missing" | "expired" | "invalid" };

type SessionMeta = { expiresAt?: number };
type SessionListener = () => void;
type UserListener = (user: CachedAuthUser | null) => void;

const listeners = new Set<SessionListener>();
const userListeners = new Set<UserListener>();

function notifySessionListeners() {
  listeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // Ignore listener errors so auth state updates never throw.
    }
  });
}

function notifyUserListeners(user: CachedAuthUser | null) {
  userListeners.forEach((listener) => {
    try {
      listener(user);
    } catch {
      // Ignore listener errors so user cache updates never throw.
    }
  });
}

export function subscribeSessionChange(listener: SessionListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function subscribeCachedUserChange(listener: UserListener): () => void {
  userListeners.add(listener);
  return () => {
    userListeners.delete(listener);
  };
}

async function readItem(key: string): Promise<string | null> {
  if (Platform.OS === "web") {
    return globalThis.localStorage?.getItem(key) ?? null;
  }
  return SecureStore.getItemAsync(key);
}

async function writeItem(key: string, value: string): Promise<void> {
  if (Platform.OS === "web") {
    globalThis.localStorage?.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function removeItem(key: string): Promise<void> {
  if (Platform.OS === "web") {
    globalThis.localStorage?.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

const BASE64_CHARS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function decodeBase64Url(input: string): string | null {
  try {
    const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
    if (typeof globalThis.atob === "function") {
      return globalThis.atob(padded);
    }
    let output = "";
    for (let i = 0; i < padded.length; i += 4) {
      const c1 = BASE64_CHARS.indexOf(padded[i]);
      const c2 = BASE64_CHARS.indexOf(padded[i + 1]);
      const c3 = padded[i + 2] === "=" ? -1 : BASE64_CHARS.indexOf(padded[i + 2]);
      const c4 = padded[i + 3] === "=" ? -1 : BASE64_CHARS.indexOf(padded[i + 3]);
      if (c1 < 0 || c2 < 0 || (padded[i + 2] !== "=" && c3 < 0) || (padded[i + 3] !== "=" && c4 < 0)) {
        return null;
      }
      const n = (c1 << 18) | (c2 << 12) | (Math.max(c3, 0) << 6) | Math.max(c4, 0);
      output += String.fromCharCode((n >> 16) & 0xff);
      if (c3 >= 0) output += String.fromCharCode((n >> 8) & 0xff);
      if (c4 >= 0) output += String.fromCharCode(n & 0xff);
    }
    return output;
  } catch {
    return null;
  }
}

function parseJwtExpiration(token: string): { valid: boolean; expiresAt?: number } {
  const parts = token.split(".");
  if (parts.length !== 3) {
    return { valid: true };
  }
  const decoded = decodeBase64Url(parts[1]);
  if (!decoded) {
    return { valid: false };
  }
  try {
    const payload = JSON.parse(decoded) as { exp?: unknown };
    if (typeof payload !== "object" || payload === null) {
      return { valid: false };
    }
    if (payload.exp !== undefined) {
      if (typeof payload.exp !== "number" || !Number.isFinite(payload.exp)) {
        return { valid: false };
      }
      return { valid: true, expiresAt: payload.exp * 1000 };
    }
    return { valid: true };
  } catch {
    return { valid: false };
  }
}

export async function clearAuthSession(): Promise<void> {
  try {
    await Promise.all([
      removeItem(SESSION_TOKEN_KEY),
      removeItem(SESSION_META_KEY),
      removeItem(REFRESH_TOKEN_KEY),
      removeItem(CACHED_USER_KEY),
    ]);
  } finally {
    notifyUserListeners(null);
    notifySessionListeners();
  }
}

export async function saveAuthSession(token: string, expiresAt?: number): Promise<void> {
  const trimmed = token.trim();
  if (!trimmed) {
    throw new Error("Cannot persist an empty authentication token.");
  }
  await writeItem(SESSION_TOKEN_KEY, trimmed);
  if (typeof expiresAt === "number" && Number.isFinite(expiresAt)) {
    await writeItem(SESSION_META_KEY, JSON.stringify({ expiresAt }));
  } else {
    await removeItem(SESSION_META_KEY);
  }
  notifySessionListeners();
}

export async function saveAuthTokens(params: {
  accessToken: string;
  refreshToken?: string;
  user?: CachedAuthUser;
}): Promise<void> {
  await saveAuthSession(params.accessToken);
  if (params.refreshToken?.trim()) {
    await writeItem(REFRESH_TOKEN_KEY, params.refreshToken.trim());
  }
  if (params.user) {
    await writeItem(CACHED_USER_KEY, JSON.stringify(params.user));
    notifyUserListeners(params.user);
  }
}

export async function getRefreshToken(): Promise<string | null> {
  try {
    return await readItem(REFRESH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function getCachedUser(): Promise<CachedAuthUser | null> {
  try {
    const raw = await readItem(CACHED_USER_KEY);
    return raw ? (JSON.parse(raw) as CachedAuthUser) : null;
  } catch {
    return null;
  }
}

export async function setCachedUser(user: CachedAuthUser): Promise<void> {
  await writeItem(CACHED_USER_KEY, JSON.stringify(user));
  notifyUserListeners(user);
}

export async function getAuthSession(): Promise<AuthSessionState> {
  try {
    const token = await readItem(SESSION_TOKEN_KEY);
    if (!token || !token.trim()) {
      return { status: "unauthenticated", reason: "missing" };
    }

    const jwtCheck = parseJwtExpiration(token);
    if (!jwtCheck.valid) {
      await clearAuthSession();
      return { status: "unauthenticated", reason: "invalid" };
    }

    let expiresAt = jwtCheck.expiresAt;
    const rawMeta = await readItem(SESSION_META_KEY);
    if (rawMeta) {
      try {
        const parsed = JSON.parse(rawMeta) as SessionMeta;
        if (typeof parsed !== "object" || parsed === null) {
          await clearAuthSession();
          return { status: "unauthenticated", reason: "invalid" };
        }
        if (parsed.expiresAt !== undefined) {
          if (typeof parsed.expiresAt !== "number" || !Number.isFinite(parsed.expiresAt)) {
            await clearAuthSession();
            return { status: "unauthenticated", reason: "invalid" };
          }
          expiresAt = expiresAt ? Math.min(expiresAt, parsed.expiresAt) : parsed.expiresAt;
        }
      } catch {
        await clearAuthSession();
        return { status: "unauthenticated", reason: "invalid" };
      }
    }

    if (expiresAt !== undefined && Date.now() >= expiresAt) {
      // Preserve REFRESH_TOKEN_KEY so apiClient.attemptTokenRefresh() can rotate
      // the session seamlessly; only clear the expired access token.
      await Promise.all([
        removeItem(SESSION_TOKEN_KEY),
        removeItem(SESSION_META_KEY),
      ]);
      return { status: "unauthenticated", reason: "expired" };
    }

    return { status: "authenticated", token, expiresAt };
  } catch {
    return { status: "unauthenticated", reason: "invalid" };
  }
}

export async function isSessionAuthenticated(): Promise<boolean> {
  const session = await getAuthSession();
  return session.status === "authenticated";
}
