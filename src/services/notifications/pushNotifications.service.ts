import Constants, { ExecutionEnvironment } from "expo-constants";
import * as Network from "expo-network";
import * as Notifications from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { Linking, Platform } from "react-native";
import { useNotificationStore } from "../../store/notifications/notifications.store";
import {
  registerNotificationDeviceApi,
  removeNotificationDeviceApi,
} from "./notifications.api";

const DEVICE_ID_STORAGE_KEY = "finora_push_device_id";
export const ANDROID_CHANNEL_DEFAULT = "finora_default";
export const ANDROID_CHANNEL_SECURITY = "finora_security";

let handlerConfigured = false;

export function configureNotificationHandler(): void {
  if (handlerConfigured) return;
  handlerConfigured = true;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

export async function setupAndroidChannels(): Promise<void> {
  if (Platform.OS !== "android") return;

  await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_DEFAULT, {
    name: "Finora Alerts",
    description: "Transactions, budgets, bills, and financial goal updates",
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 200, 150, 200],
    lightColor: "#10B981",
    sound: "default",
  });

  await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_SECURITY, {
    name: "Security & Account Verification",
    description: "Important security alerts and bank verification updates",
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 250, 200, 250],
    lightColor: "#EF4444",
    sound: "default",
  });
}

async function getOrCreateDeviceId(): Promise<string> {
  try {
    const existing = await SecureStore.getItemAsync(DEVICE_ID_STORAGE_KEY);
    if (existing && existing.trim()) {
      return existing;
    }
  } catch {
    // Fallback to generating a fresh ID if SecureStore read fails
  }

  const generated = `${Platform.OS}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;

  try {
    await SecureStore.setItemAsync(DEVICE_ID_STORAGE_KEY, generated);
  } catch {
    // Non-fatal
  }
  return generated;
}

function resolveEasProjectId(): string | undefined {
  const extra = Constants.expoConfig?.extra as
    | { eas?: { projectId?: string } }
    | undefined;
  return (
    extra?.eas?.projectId ||
    Constants.easConfig?.projectId ||
    process.env.EXPO_PUBLIC_EAS_PROJECT_ID ||
    undefined
  );
}

export function isAndroidExpoGo(): boolean {
  if (Platform.OS !== "android") return false;
  if (ExecutionEnvironment?.StoreClient) {
    return Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
  }
  return Constants.appOwnership === "expo";
}

export async function registerForPushNotificationsAsync(): Promise<{
  registered: boolean;
  provider?: "fcm" | "expo";
  deviceId?: string;
  reason?: string;
}> {
  if (Platform.OS === "web") {
    return { registered: false, reason: "web_platform" };
  }

  if (isAndroidExpoGo()) {
    console.info(
      "[Finora] Remote push token registration skipped in Android Expo Go. Use an EAS development build for FCM.",
    );
    return { registered: false, reason: "expo_go_remote_push_unsupported" };
  }

  try {
    await setupAndroidChannels();

    const { status: existingStatus } =
      await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== "granted") {
      return { registered: false, reason: "permission_denied" };
    }

    let pushToken: string | null = null;
    let provider: "fcm" | "expo" = "expo";

    // Prefer native FCM device token on Android when Firebase is configured
    if (Platform.OS === "android") {
      try {
        const deviceToken = await Notifications.getDevicePushTokenAsync();
        if (
          deviceToken?.type === "android" &&
          typeof deviceToken.data === "string" &&
          deviceToken.data.length > 0
        ) {
          pushToken = deviceToken.data;
          provider = "fcm";
        }
      } catch {
        // Fallback to Expo Push Token when native FCM is not configured in dev
      }
    }

    if (!pushToken) {
      const projectId = resolveEasProjectId();
      try {
        const expoToken = await Notifications.getExpoPushTokenAsync(
          projectId ? { projectId } : undefined,
        );
        if (expoToken?.data) {
          pushToken = expoToken.data;
          provider = "expo";
        }
      } catch (err) {
        return {
          registered: false,
          reason: err instanceof Error ? err.message : "push_token_unavailable",
        };
      }
    }

    if (!pushToken) {
      return { registered: false, reason: "empty_push_token" };
    }

    const deviceId = await getOrCreateDeviceId();
    const appVersion = Constants.expoConfig?.version ?? undefined;
    const platform = Platform.OS === "ios" ? "ios" : "android";

    await registerNotificationDeviceApi({
      deviceId,
      pushToken,
      provider,
      platform,
      appVersion,
    });

    useNotificationStore.getState().setRegisteredDeviceId(deviceId);
    return { registered: true, provider, deviceId };
  } catch (err) {
    return {
      registered: false,
      reason: err instanceof Error ? err.message : "registration_failed",
    };
  }
}

export function subscribeToPushTokenRotation(): () => void {
  if (Platform.OS === "web" || isAndroidExpoGo()) {
    console.info("[Finora] Remote push token listener skipped in Expo Go.");
    return () => {};
  }
  try {
    const sub = Notifications.addPushTokenListener((tokenEvent) => {
      const rawToken =
        typeof tokenEvent?.data === "string" ? tokenEvent.data : null;
      if (!rawToken) return;
      void getOrCreateDeviceId().then((deviceId) =>
        registerNotificationDeviceApi({
          deviceId,
          pushToken: rawToken,
          provider: Platform.OS === "android" ? "fcm" : "expo",
          platform: Platform.OS === "ios" ? "ios" : "android",
          appVersion: Constants.expoConfig?.version ?? undefined,
        }).catch(() => {}),
      );
    });
    return () => sub.remove();
  } catch (error) {
    console.warn("[Finora] Push token listener registration failed:", error);
    return () => {};
  }
}

export interface NotificationHealthSnapshot {
  permissionStatus: "granted" | "denied" | "undetermined";
  canAskAgain: boolean;
  isOnline: boolean;
  isExpoGo: boolean;
  oemGuidance: string;
}

export function getOemBatteryGuidance(): string {
  const deviceLabel = (
    Constants.deviceName ||
    (
      Platform.constants as
        | { Brand?: string; Manufacturer?: string }
        | undefined
    )?.Brand ||
    (Platform.constants as { Manufacturer?: string } | undefined)
      ?.Manufacturer ||
    ""
  ).toLowerCase();

  if (
    deviceLabel.includes("xiaomi") ||
    deviceLabel.includes("redmi") ||
    deviceLabel.includes("poco")
  ) {
    return "Xiaomi/MIUI: Enable Autostart and set Battery saver to 'No restrictions' in Android App Info for Finora.";
  }
  if (
    deviceLabel.includes("oppo") ||
    deviceLabel.includes("realme") ||
    deviceLabel.includes("oneplus")
  ) {
    return "OPPO/Realme/OnePlus: Allow background activity and disable battery optimization in Android App Info.";
  }
  if (deviceLabel.includes("vivo") || deviceLabel.includes("iqoo")) {
    return "Vivo/iQOO: Allow High background power consumption in Android Battery settings.";
  }
  if (deviceLabel.includes("samsung")) {
    return "Samsung: Ensure Finora is not in Sleeping or Deep Sleeping apps under Battery & Device Care.";
  }
  return "Ensure notifications are allowed and Finora is not restricted by Android battery saver or background data limits.";
}

export async function getNotificationHealthSnapshot(): Promise<NotificationHealthSnapshot> {
  const [perm, net] = await Promise.all([
    Notifications.getPermissionsAsync().catch(() => ({
      status: "undetermined" as const,
      canAskAgain: true,
    })),
    Network.getNetworkStateAsync().catch(() => ({
      isConnected: true,
      isInternetReachable: true,
    })),
  ]);

  const permissionStatus =
    perm.status === "granted"
      ? "granted"
      : perm.status === "denied"
        ? "denied"
        : "undetermined";

  const isExpoGo = isAndroidExpoGo();

  return {
    permissionStatus,
    canAskAgain: perm.canAskAgain ?? true,
    isOnline: Boolean(net.isConnected && net.isInternetReachable !== false),
    isExpoGo,
    oemGuidance: getOemBatteryGuidance(),
  };
}

export async function requestNotificationPermissionFromUser(): Promise<{
  granted: boolean;
  canAskAgain: boolean;
}> {
  const existing = await Notifications.getPermissionsAsync();
  if (existing.status === "granted") {
    return { granted: true, canAskAgain: true };
  }
  if (existing.canAskAgain === false) {
    return { granted: false, canAskAgain: false };
  }
  const requested = await Notifications.requestPermissionsAsync();
  return {
    granted: requested.status === "granted",
    canAskAgain: requested.canAskAgain ?? true,
  };
}

export async function openNotificationAppSettings(): Promise<void> {
  await Linking.openSettings();
}

export async function unregisterCurrentDeviceAsync(): Promise<void> {
  try {
    const storeDeviceId = useNotificationStore.getState().registeredDeviceId;
    const storedId =
      storeDeviceId || (await SecureStore.getItemAsync(DEVICE_ID_STORAGE_KEY));

    if (storedId) {
      await removeNotificationDeviceApi(storedId).catch(() => {});
    }
  } finally {
    useNotificationStore.getState().reset();
  }
}

const ALLOWED_ROUTE_PREFIXES = [
  "/screens/",
  "/(tabs)/",
  "/transactions/",
  "/bills/",
  "/goals/",
  "/budgets/",
];

export function resolveNotificationRoute(
  data?: Record<string, unknown> | null,
): string | null {
  if (!data) return null;
  const rawRoute = typeof data.route === "string" ? data.route.trim() : "";
  if (!rawRoute) return "/screens/notifications";

  const isAllowed = ALLOWED_ROUTE_PREFIXES.some((prefix) =>
    rawRoute.startsWith(prefix),
  );
  return isAllowed ? rawRoute : "/screens/notifications";
}
