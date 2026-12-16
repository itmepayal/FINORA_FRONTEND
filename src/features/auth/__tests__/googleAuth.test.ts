import { TurboModuleRegistry } from "react-native";
import {
  GoogleSignin,
  statusCodes,
} from "@react-native-google-signin/google-signin";
import { signInWithGoogle } from "../services/googleAuth.service";
import {
  clearAuthSession,
  getAuthSession,
  getCachedUser,
} from "../services/authSession.service";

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

jest.mock("../../../store/transactions", () => ({
  useTransactions: {
    getState: () => ({
      setPreference: jest.fn(),
    }),
  },
}));

jest.mock("@react-native-google-signin/google-signin", () => ({
  GoogleSignin: {
    configure: jest.fn(),
    hasPlayServices: jest.fn(),
    signIn: jest.fn(),
  },
  statusCodes: {
    SIGN_IN_CANCELLED: "SIGN_IN_CANCELLED",
    IN_PROGRESS: "IN_PROGRESS",
    PLAY_SERVICES_NOT_AVAILABLE: "PLAY_SERVICES_NOT_AVAILABLE",
  },
  isCancelledResponse: (res: { type: string }) => res.type === "cancelled",
  isSuccessResponse: (res: { type: string }) => res.type === "success",
  isErrorWithCode: (err: unknown): err is { code: string } =>
    typeof err === "object" && err !== null && "code" in err,
}));

function mockJsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

describe("googleAuth.service (native Google Sign-In + Firebase)", () => {
  const originalEnv = { ...process.env };
  const originalFetch = globalThis.fetch;

  beforeEach(async () => {
    mockSecureStoreMem.clear();
    await clearAuthSession();
    jest.clearAllMocks();

    process.env.EXPO_PUBLIC_API_URL = "http://localhost:8000/api/v1";
    process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID =
      "test-web-client.apps.googleusercontent.com";
    delete process.env.EXPO_PUBLIC_FIREBASE_API_KEY;

    jest
      .spyOn(TurboModuleRegistry, "get")
      .mockReturnValue({} as ReturnType<typeof TurboModuleRegistry.get>);
    (GoogleSignin.hasPlayServices as jest.Mock).mockResolvedValue(true);
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    globalThis.fetch = originalFetch;
  });

  it("returns unavailable when Web Client ID is missing and uses google-services.json API key when unset in env", async () => {
    delete process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;

    const missingClient = await signInWithGoogle();
    expect(missingClient.status).toBe("unavailable");

    process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID =
      "test-web-client.apps.googleusercontent.com";
    (GoogleSignin.signIn as jest.Mock).mockResolvedValueOnce({
      type: "cancelled",
      data: null,
    });

    const withFileKey = await signInWithGoogle();
    expect(withFileKey.status).toBe("cancelled");
    expect(GoogleSignin.configure).toHaveBeenCalledWith({
      webClientId: "test-web-client.apps.googleusercontent.com",
    });
  });

  it("returns cancelled when user cancels native Google Sign-In", async () => {
    (GoogleSignin.signIn as jest.Mock).mockRejectedValueOnce({
      code: statusCodes.SIGN_IN_CANCELLED,
    });

    const result = await signInWithGoogle();
    expect(result).toEqual({ status: "cancelled" });
  });

  it("returns error when native Google Sign-In returns no idToken", async () => {
    (GoogleSignin.signIn as jest.Mock).mockResolvedValueOnce({
      type: "success",
      data: { idToken: null },
    });

    const result = await signInWithGoogle();
    expect(result.status).toBe("error");
  });

  it("exchanges Google idToken for a Firebase ID token and persists Finora session", async () => {
    (GoogleSignin.signIn as jest.Mock).mockResolvedValueOnce({
      type: "success",
      data: { idToken: "google-oauth-id-token" },
    });

    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          idToken: "firebase-id-token-xyz",
        }),
      )
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          success: true,
          message: "Google login successful",
          data: {
            tokens: {
              accessToken: "finora-access-1",
              refreshToken: "finora-refresh-1",
            },
            user: {
              id: "u1",
              name: "Tejash",
              email: "tejash@finora.app",
              role: "user",
              authProvider: "google",
            },
          },
        }),
      );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await signInWithGoogle();
    expect(result).toEqual({ status: "success" });

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining("identitytoolkit.googleapis.com/v1/accounts:signInWithIdp"),
      expect.objectContaining({ method: "POST" }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "http://localhost:8000/api/v1/auth/google",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ idToken: "firebase-id-token-xyz" }),
      }),
    );

    const session = await getAuthSession();
    expect(session.status).toBe("authenticated");
    const cachedUser = await getCachedUser();
    expect(cachedUser?.email).toBe("tejash@finora.app");
  });

  it("surfaces Firebase provider disabled error cleanly", async () => {
    (GoogleSignin.signIn as jest.Mock).mockResolvedValueOnce({
      type: "success",
      data: { idToken: "google-oauth-id-token" },
    });
    globalThis.fetch = jest.fn().mockResolvedValueOnce(
      mockJsonResponse(400, {
        error: { message: "OPERATION_NOT_ALLOWED" },
      }),
    ) as unknown as typeof fetch;

    const result = await signInWithGoogle();
    expect(result).toEqual({
      status: "error",
      message: "Google Sign-In is not enabled in Firebase Authentication.",
    });
  });

  it("returns unavailable gracefully when RNGoogleSignin native module is missing from binary", async () => {
    jest.spyOn(TurboModuleRegistry, "get").mockReturnValue(null);

    const result = await signInWithGoogle();
    expect(result.status).toBe("unavailable");
  });
});
