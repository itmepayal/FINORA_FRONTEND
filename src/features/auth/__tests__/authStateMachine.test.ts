import {
  clearAuthSession,
  saveAuthTokens,
} from "../services/authSession.service";
import { useAuthStore } from "../../../store/auth/auth.store";
import { useAccountsStore } from "../../../store/accounts/accounts.store";
import {
  resolveGuardRedirect,
  resolveInitialRoute,
} from "../../../utils/navigationGuard";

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

describe("Auth State Machine & Navigation Guard", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(async () => {
    mockSecureStoreMem.clear();
    await clearAuthSession();
    useAccountsStore.getState().resetStore();
    useAuthStore.setState({
      status: "INITIALIZING",
      error: null,
      onboardingComplete: false,
    });
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it("fresh launch without token transitions to UNAUTHENTICATED and blocks protected routes", async () => {
    const status = await useAuthStore.getState().initialize(true);
    expect(status).toBe("UNAUTHENTICATED");
    expect(
      resolveGuardRedirect({
        segments: ["(tabs)"],
        onboardingComplete: false,
        authStatus: status,
      }),
    ).toBe("/onboarding/welcome");
    expect(
      resolveInitialRoute({ onboardingComplete: false, authStatus: status }),
    ).toBe("/onboarding/welcome");
  });

  it("never grants access to (tabs) during INITIALIZING, AUTHENTICATING, VALIDATING_SESSION, or ERROR", () => {
    for (const status of [
      "INITIALIZING",
      "AUTHENTICATING",
      "VALIDATING_SESSION",
      "ERROR",
    ] as const) {
      const redirect = resolveGuardRedirect({
        segments: ["(tabs)"],
        onboardingComplete: true,
        authStatus: status,
      });
      expect(redirect).not.toBe("/(tabs)");
    }
    expect(
      resolveGuardRedirect({
        segments: ["(tabs)"],
        onboardingComplete: true,
        authStatus: "AUTHENTICATING",
      }),
    ).toBe("/auth/login");
  });

  it("validates persisted session against backend before transitioning to AUTHENTICATED", async () => {
    await saveAuthTokens({
      accessToken: "valid-jwt",
      refreshToken: "valid-refresh",
    });

    globalThis.fetch = jest.fn(async (url: string) => {
      if (url.includes("/users/me")) {
        return mockJsonResponse(200, {
          success: true,
          data: { user: { id: "u1", email: "a@b.com" } },
        });
      }
      if (url.includes("/accounts")) {
        return mockJsonResponse(200, {
          success: true,
          data: {
            accounts: [
              {
                _id: "acc1",
                userId: "u1",
                name: "HDFC",
                kind: "savings",
                openingBalance: 1000,
                balance: 1000,
                currency: "INR",
                isPrimary: true,
                icon: "landmark",
              },
            ],
            totalBalance: 1000,
          },
        });
      }
      return mockJsonResponse(200, { success: true, data: {} });
    }) as unknown as typeof fetch;

    const status = await useAuthStore.getState().initialize(true);
    expect(status).toBe("AUTHENTICATED");
    expect(useAccountsStore.getState().accountsChecked).toBe(true);
    expect(
      resolveGuardRedirect({
        segments: ["auth", "login"],
        onboardingComplete: true,
        authStatus: status,
      }),
    ).toBe("/(tabs)");
  });

  it("transitions to ERROR (never AUTHENTICATED) on network failure during session validation", async () => {
    await saveAuthTokens({
      accessToken: "valid-jwt",
      refreshToken: "valid-refresh",
    });

    globalThis.fetch = jest.fn(async () => {
      throw new Error("Network request failed");
    }) as unknown as typeof fetch;

    const status = await useAuthStore.getState().initialize(true);
    expect(status).toBe("ERROR");
    expect(useAuthStore.getState().error).toBeTruthy();
  });

  it("transitions to UNAUTHENTICATED when backend rejects revoked token (401)", async () => {
    await saveAuthTokens({
      accessToken: "revoked-jwt",
      refreshToken: "revoked-refresh",
    });

    globalThis.fetch = jest.fn(async () =>
      mockJsonResponse(401, { success: false, message: "Unauthorized" }),
    ) as unknown as typeof fetch;

    const status = await useAuthStore.getState().initialize(true);
    expect(status).toBe("UNAUTHENTICATED");
  });

  it("handles beginAuthentication -> completeAuthentication and cancelAuthentication cleanly", async () => {
    useAuthStore.getState().beginAuthentication();
    expect(useAuthStore.getState().status).toBe("AUTHENTICATING");

    useAuthStore.getState().cancelAuthentication();
    expect(useAuthStore.getState().status).toBe("UNAUTHENTICATED");

    useAuthStore.getState().beginAuthentication();
    await saveAuthTokens({ accessToken: "new-jwt", refreshToken: "new-refresh" });
    globalThis.fetch = jest.fn(async () =>
      mockJsonResponse(200, {
        success: true,
        data: { accounts: [], totalBalance: 0 },
      }),
    ) as unknown as typeof fetch;

    const status = await useAuthStore.getState().completeAuthentication();
    expect(status).toBe("AUTHENTICATED");
    expect(useAccountsStore.getState().accountsChecked).toBe(true);
  });

  it("immediately resets accounts and sets UNAUTHENTICATED on markUnauthenticated (logout)", async () => {
    useAccountsStore.setState({
      accountsChecked: true,
      totalBalance: 5000,
    });
    useAuthStore.setState({ status: "AUTHENTICATED", onboardingComplete: true });

    useAuthStore.getState().markUnauthenticated();
    expect(useAuthStore.getState().status).toBe("UNAUTHENTICATED");
    expect(useAccountsStore.getState().accountsChecked).toBe(false);
    expect(useAccountsStore.getState().accounts).toEqual([]);
  });
});
