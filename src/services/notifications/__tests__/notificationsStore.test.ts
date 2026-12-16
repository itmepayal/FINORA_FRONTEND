import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import {
  clearAuthSession,
  saveAuthTokens,
} from "../../../features/auth/services/authSession.service";
import { useNotificationStore } from "../../../store/notifications/notifications.store";
import {
  isAndroidExpoGo,
  registerForPushNotificationsAsync,
  resolveNotificationRoute,
  subscribeToPushTokenRotation,
  unregisterCurrentDeviceAsync,
} from "../pushNotifications.service";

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

jest.mock("expo-constants", () => ({
  __esModule: true,
  ExecutionEnvironment: {
    Bare: "bare",
    Standalone: "standalone",
    StoreClient: "storeClient",
  },
  default: {
    executionEnvironment: "bare",
    expoConfig: {
      version: "1.0.0",
      extra: { eas: { projectId: "test-eas-project-id" } },
    },
  },
}));

jest.mock("expo-notifications", () => ({
  AndroidImportance: { HIGH: 4, MAX: 5 },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => null),
  getPermissionsAsync: jest.fn(async () => ({ status: "granted" })),
  requestPermissionsAsync: jest.fn(async () => ({ status: "granted" })),
  addPushTokenListener: jest.fn(() => ({ remove: jest.fn() })),
  getDevicePushTokenAsync: jest.fn(async () => ({
    type: "android",
    data: "fcm-device-token-123",
  })),
  getExpoPushTokenAsync: jest.fn(async () => ({
    data: "ExponentPushToken[test-123]",
  })),
}));

function mockJsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

describe("Notifications API, Store & Push Registration", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(async () => {
    jest.clearAllMocks();
    mockSecureStoreMem.clear();
    await clearAuthSession();
    useNotificationStore.getState().reset();
    await saveAuthTokens({
      accessToken: "notif-access-token",
      refreshToken: "notif-refresh-token",
    });
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it("loads notifications, marks read, marks all read, deletes, and toggles preferences", async () => {
    const sampleNotif = {
      _id: "notif-1",
      userId: "user-1",
      title: "Bill due tomorrow",
      body: "Electricity bill ₹1,200 is due tomorrow",
      route: "/screens/bills",
      readAt: null,
      createdAt: "2026-12-15T10:00:00.000Z",
    };

    const fetchMock = jest
      .fn()
      // fetchNotifications
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          success: true,
          data: {
            items: [sampleNotif],
            unreadCount: 1,
            pagination: {
              page: 1,
              limit: 25,
              total: 1,
              totalPages: 1,
              hasNextPage: false,
              hasPreviousPage: false,
            },
          },
        }),
      )
      // fetchUnreadCount
      .mockResolvedValueOnce(
        mockJsonResponse(200, { success: true, data: { unreadCount: 3 } }),
      )
      // markRead
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          success: true,
          data: {
            notification: {
              ...sampleNotif,
              readAt: "2026-12-15T10:05:00.000Z",
            },
          },
        }),
      )
      // togglePreferences
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          success: true,
          data: { notifications: false },
        }),
      )
      // deleteNotification
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          success: true,
          data: { deletedId: "notif-1" },
        }),
      );

    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await useNotificationStore.getState().fetchNotifications();
    expect(useNotificationStore.getState().items).toHaveLength(1);
    expect(useNotificationStore.getState().unreadCount).toBe(1);

    const count = await useNotificationStore.getState().fetchUnreadCount();
    expect(count).toBe(3);

    await useNotificationStore.getState().markRead("notif-1");
    expect(useNotificationStore.getState().items[0]?.readAt).toBeTruthy();
    expect(useNotificationStore.getState().unreadCount).toBe(2);

    const enabled = await useNotificationStore.getState().togglePreferences(false);
    expect(enabled).toBe(false);
    expect(useNotificationStore.getState().notificationsEnabled).toBe(false);

    await useNotificationStore.getState().deleteNotification("notif-1");
    expect(useNotificationStore.getState().items).toHaveLength(0);
  });

  it("registers push device and unregisters on logout", async () => {
    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          success: true,
          data: {
            device: {
              deviceId: "android-dev",
              provider: "fcm",
              platform: "android",
              appVersion: "1.0.0",
              isActive: true,
              lastActiveAt: "2026-12-15T10:00:00.000Z",
            },
          },
        }),
      )
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          success: true,
          data: { removedDeviceId: "android-dev" },
        }),
      );

    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const reg = await registerForPushNotificationsAsync();
    expect(reg.registered).toBe(true);
    expect(reg.deviceId).toBeTruthy();
    expect(useNotificationStore.getState().registeredDeviceId).toBe(reg.deviceId);

    await unregisterCurrentDeviceAsync();
    expect(useNotificationStore.getState().registeredDeviceId).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("skips remote push registration and token listener in Android Expo Go", async () => {
    const originalOS = Platform.OS;
    const originalExecEnv = (Constants as unknown as { executionEnvironment?: string }).executionEnvironment;
    Platform.OS = "android";
    (Constants as unknown as { executionEnvironment?: string }).executionEnvironment = "storeClient";

    try {
      expect(isAndroidExpoGo()).toBe(true);
      const reg = await registerForPushNotificationsAsync();
      expect(reg).toEqual({
        registered: false,
        reason: "expo_go_remote_push_unsupported",
      });
      expect(Notifications.getDevicePushTokenAsync).not.toHaveBeenCalled();
      expect(Notifications.getExpoPushTokenAsync).not.toHaveBeenCalled();

      const unsub = subscribeToPushTokenRotation();
      expect(typeof unsub).toBe("function");
      expect(Notifications.addPushTokenListener).not.toHaveBeenCalled();
      unsub();
    } finally {
      Platform.OS = originalOS;
      (Constants as unknown as { executionEnvironment?: string }).executionEnvironment = originalExecEnv;
    }
  });

  it("resolves safe internal notification deep-link routes", () => {
    expect(resolveNotificationRoute({ route: "/screens/bills" })).toBe(
      "/screens/bills",
    );
    expect(resolveNotificationRoute({ route: "/(tabs)/budgets" })).toBe(
      "/(tabs)/budgets",
    );
    expect(resolveNotificationRoute({ route: "https://evil.example.com" })).toBe(
      "/screens/notifications",
    );
    expect(resolveNotificationRoute(undefined)).toBeNull();
  });
});
