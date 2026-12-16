import * as SecureStore from "expo-secure-store";
import { apiRequest } from "../apiClient";
import {
  buildAvatarFormData,
  changePassword,
  deleteMyAccount,
  fetchActiveSessions,
  fetchMyProfile,
  loginWithEmail,
  logoutAllSessions,
  logoutCurrentSession,
  registerWithEmail,
  revokeSessionById,
  updateMyProfile,
  uploadMyAvatar,
} from "../userApi.service";
import {
  clearAuthSession,
  getAuthSession,
  getCachedUser,
  getRefreshToken,
  saveAuthTokens,
  subscribeCachedUserChange,
} from "../../features/auth/services/authSession.service";

const mockSetPreference = jest.fn();
jest.mock("expo-file-system", () => ({
  File: class MockExpoFile extends Blob {
    uri: string;
    name: string;
    override type = "";
    override size = 1024;
    constructor(uri: string) {
      super([new Uint8Array([0xff, 0xd8, 0xff])]);
      this.uri = uri;
      this.name = uri.split("/").pop() || "avatar.jpg";
    }
    override async bytes() {
      return new Uint8Array([0xff, 0xd8, 0xff]);
    }
  },
}));
jest.mock("../../store/transactions", () => ({
  useTransactions: {
    getState: () => ({
      setPreference: mockSetPreference,
    }),
  },
}));

const mockSecureStoreMem = new Map<string, string>();

jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(async (k: string) => mockSecureStoreMem.get(k) ?? null),
  setItemAsync: jest.fn(async (k: string, v: string) => {
    mockSecureStoreMem.set(k, v);
  }),
  deleteItemAsync: jest.fn(async (k: string) => {
    mockSecureStoreMem.delete(k);
  }),
}));

function mockJsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

describe("Finora Frontend Auth & Users API Integration", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(async () => {
    mockSecureStoreMem.clear();
    jest.clearAllMocks();
    await clearAuthSession();
  });

  afterAll(() => {
    globalThis.fetch = originalFetch;
  });

  it("registers and logs in via backend APIs and persists tokens in SecureStore", async () => {
    const authPayload = {
      success: true,
      message: "OK",
      data: {
        user: { id: "u1", email: "tejash@finora.app", name: "Tejash" },
        preferences: { hideBalance: true, language: "hi" },
        tokens: {
          accessToken: "access-1",
          refreshToken: "refresh-1",
          accessExpiresIn: "15m",
          refreshExpiresIn: "7d",
        },
      },
    };

    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce(mockJsonResponse(201, authPayload))
      .mockResolvedValueOnce(mockJsonResponse(200, authPayload))
      .mockResolvedValueOnce(
        mockJsonResponse(401, {
          success: false,
          message: "Invalid email or password",
          error: { code: "INVALID_CREDENTIALS", details: [] },
        }),
      );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const reg = await registerWithEmail({
      name: "Tejash",
      email: "tejash@finora.app",
      password: "StrongPassword123",
    });
    expect(reg.user.email).toBe("tejash@finora.app");
    expect((await getAuthSession()).status).toBe("authenticated");
    expect(await getRefreshToken()).toBe("refresh-1");
    expect(SecureStore.setItemAsync).toHaveBeenCalled();

    const login = await loginWithEmail("tejash@finora.app", "StrongPassword123");
    expect(login.tokens.accessToken).toBe("access-1");

    await expect(loginWithEmail("tejash@finora.app", "WrongPass")).rejects.toThrow(
      "Invalid email or password",
    );
  });

  it("refreshes expired access token once on concurrent 401 responses and retries", async () => {
    await saveAuthTokens({
      accessToken: "expired-access",
      refreshToken: "valid-refresh",
    });

    let refreshCount = 0;
    const fetchMock = jest.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith("/auth/refresh")) {
        refreshCount += 1;
        return mockJsonResponse(200, {
          success: true,
          message: "Refreshed",
          data: {
            tokens: { accessToken: "fresh-access", refreshToken: "fresh-refresh" },
          },
        });
      }
      const authHeader = (init?.headers as Record<string, string>)?.Authorization;
      if (authHeader === "Bearer expired-access") {
        return mockJsonResponse(401, {
          success: false,
          message: "Token expired",
          error: { code: "TOKEN_EXPIRED", details: [] },
        });
      }
      return mockJsonResponse(200, {
        success: true,
        message: "OK",
        data: { user: { id: "u1", email: "tejash@finora.app" }, preferences: {} },
      });
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const [r1, r2] = await Promise.all([
      apiRequest("/users/me"),
      apiRequest("/users/me"),
    ]);

    expect(refreshCount).toBe(1);
    expect(r1).toBeDefined();
    expect(r2).toBeDefined();
    expect(await getRefreshToken()).toBe("fresh-refresh");
  });

  it("integrates profile, preferences, sessions, password change, logout, and delete account", async () => {
    await saveAuthTokens({ accessToken: "access-ok", refreshToken: "refresh-ok" });

    const fetchMock = jest
      .fn()
      // fetchMyProfile
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          success: true,
          data: {
            user: { id: "u1", email: "tejash@finora.app", name: "Tejash" },
            preferences: { notifications: true, hideBalance: false, language: "en" },
          },
        }),
      )
      // updateMyProfile
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          success: true,
          data: {
            user: { id: "u1", email: "tejash@finora.app", name: "Tejash Updated" },
            preferences: { notifications: true, hideBalance: true, language: "hi" },
          },
        }),
      )
      // fetchActiveSessions
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          success: true,
          data: { sessions: [{ _id: "sess-1", deviceId: "ios", createdAt: new Date().toISOString() }] },
        }),
      )
      // revokeSessionById
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: null }))
      // changePassword
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: null }))
      // logoutCurrentSession
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: null }))
      // logoutAllSessions
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: null }))
      // deleteMyAccount
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: null }));

    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const profile = await fetchMyProfile();
    expect(profile.user.name).toBe("Tejash");

    const updated = await updateMyProfile({
      name: "Tejash Updated",
      preferences: { hideBalance: true, language: "hi" },
    });
    expect(updated.user.name).toBe("Tejash Updated");

    const sessions = await fetchActiveSessions();
    expect(sessions).toHaveLength(1);

    await revokeSessionById("sess-1");
    await changePassword("OldPass123", "NewPass123");

    await logoutCurrentSession();
    expect((await getAuthSession()).status).toBe("unauthenticated");

    await saveAuthTokens({ accessToken: "access-ok-2", refreshToken: "refresh-ok-2" });
    await logoutAllSessions();
    expect((await getAuthSession()).status).toBe("unauthenticated");

    await saveAuthTokens({ accessToken: "access-ok-3", refreshToken: "refresh-ok-3" });
    await deleteMyAccount();
    expect((await getAuthSession()).status).toBe("unauthenticated");
  });

  it("constructs a React Native URI FormData part for avatar upload and sends via XHR without Content-Type override", async () => {
    await saveAuthTokens({ accessToken: "access-avatar", refreshToken: "refresh-avatar" });

    expect(() =>
      buildAvatarFormData({
        uri: "   ",
        name: "empty.png",
        mimeType: "image/png",
      }),
    ).toThrow("Please select an image file.");

    expect(() =>
      buildAvatarFormData({
        uri: "file:///cache/doc.pdf",
        name: "doc.pdf",
        mimeType: "application/pdf",
      }),
    ).toThrow("Please select a JPEG, PNG, or WebP image.");

    expect(() =>
      buildAvatarFormData({
        uri: "file:///cache/huge.png",
        name: "huge.png",
        mimeType: "image/png",
        size: 6 * 1024 * 1024,
      }),
    ).toThrow("Image size must not exceed 5 MB.");

    const appendSpy = jest.spyOn(FormData.prototype, "append");
    buildAvatarFormData({
      uri: "file:///cache/photo.webp?v=1",
      name: null,
      mimeType: null,
      size: 2048,
    });
    const [fallbackField, fallbackPart] = appendSpy.mock.calls[0] as [string, unknown];
    expect(fallbackField).toBe("file");
    expect(fallbackPart).toEqual({
      uri: "file:///cache/photo.webp?v=1",
      name: "avatar.webp",
      type: "image/webp",
    });

    buildAvatarFormData({
      uri: "file:///cache/photo.png",
      name: "photo.png",
      mimeType: "image/png",
      size: 2048,
    });
    const [field, part] = appendSpy.mock.calls[1] as [string, unknown];
    expect(field).toBe("file");
    expect(part).toEqual({
      uri: "file:///cache/photo.png",
      name: "photo.png",
      type: "image/png",
    });
    appendSpy.mockRestore();

    const originalXhr = globalThis.XMLHttpRequest;
    const sentRequests: {
      method: string;
      url: string;
      headers: Record<string, string>;
      body: unknown;
    }[] = [];

    class MockXMLHttpRequest {
      status = 200;
      responseText = JSON.stringify({
        success: true,
        data: {
          user: {
            id: "u1",
            email: "tejash@finora.app",
            avatarUrl: "https://res.cloudinary.com/test/image/upload/finora/profiles/user_u1.png",
          },
        },
      });
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      ontimeout: (() => void) | null = null;
      onabort: (() => void) | null = null;
      private method = "";
      private url = "";
      private headers: Record<string, string> = {};

      open(method: string, url: string) {
        this.method = method;
        this.url = url;
      }

      setRequestHeader(key: string, value: string) {
        this.headers[key] = value;
      }

      send(body: unknown) {
        sentRequests.push({
          method: this.method,
          url: this.url,
          headers: { ...this.headers },
          body,
        });
        this.onload?.();
      }
    }

    const notifiedUsers: (string | null | undefined)[] = [];
    const unsubscribe = subscribeCachedUserChange((u) => {
      notifiedUsers.push(u?.avatarUrl ?? null);
    });

    globalThis.XMLHttpRequest = MockXMLHttpRequest as unknown as typeof XMLHttpRequest;
    try {
      const updated = await uploadMyAvatar({
        uri: "file:///cache/photo.png",
        name: "photo.png",
        mimeType: "image/png",
        size: 2048,
      });
      expect(updated.avatarUrl).toContain("finora/profiles");
      expect(notifiedUsers).toEqual([
        "https://res.cloudinary.com/test/image/upload/finora/profiles/user_u1.png",
      ]);
      const cachedAfterUpload = await getCachedUser();
      expect(cachedAfterUpload?.avatarUrl).toBe(updated.avatarUrl);

      expect(sentRequests).toHaveLength(1);
      expect(sentRequests[0].method).toBe("POST");
      expect(sentRequests[0].url).toContain("/users/me/avatar");
      expect(sentRequests[0].headers.Authorization).toBe("Bearer access-avatar");
      expect(sentRequests[0].headers["Content-Type"]).toBeUndefined();
      expect(sentRequests[0].headers["content-type"]).toBeUndefined();
      expect(sentRequests[0].body).toBeInstanceOf(FormData);
    } finally {
      unsubscribe();
      globalThis.XMLHttpRequest = originalXhr;
    }
  });

  it("classifies Android cleartext network policy blocks and generic network failures cleanly", async () => {
    globalThis.fetch = jest
      .fn()
      .mockRejectedValueOnce(
        new Error(
          "fetch failed: java.net.UnknownServiceException: CLEARTEXT communication to 10.0.2.2 not permitted by network security policy",
        ),
      )
      .mockRejectedValueOnce(new Error("Network request failed")) as unknown as typeof fetch;

    await expect(apiRequest("/auth/register", { method: "POST", auth: false, body: {} })).rejects.toMatchObject({
      code: "CLEARTEXT_BLOCKED",
    });

    await expect(apiRequest("/auth/login", { method: "POST", auth: false, body: {} })).rejects.toMatchObject({
      code: "NETWORK_ERROR",
    });
  });
});
