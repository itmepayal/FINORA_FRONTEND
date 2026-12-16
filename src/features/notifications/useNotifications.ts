import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";
import * as SecureStore from "expo-secure-store";
import * as Notifications from "expo-notifications";
import {
  READ_KEY,
  type Notice,
} from "../../components/shared/UtilityScreenShared";
import { getAuthSession } from "../auth/services/authSession.service";
import { useNotificationStore } from "../../store/notifications/notifications.store";
import type { BackendNotification } from "../../services/notifications/notifications.api";
import {
  getNotificationHealthSnapshot,
  openNotificationAppSettings,
  registerForPushNotificationsAsync,
  requestNotificationPermissionFromUser,
  type NotificationHealthSnapshot,
} from "../../services/notifications/pushNotifications.service";

type NotificationSnapshot = { items: Notice[]; read: string[] };
let notificationSnapshot: NotificationSnapshot | undefined;
let notificationRequest: Promise<NotificationSnapshot> | undefined;

async function fetchLocalNotificationSnapshot(): Promise<NotificationSnapshot> {
  const [presented, rawRead] = await Promise.all([
    Notifications.getPresentedNotificationsAsync(),
    SecureStore.getItemAsync(READ_KEY),
  ]);
  let nextRead: string[] = [];
  if (rawRead) {
    try {
      const parsed: unknown = JSON.parse(rawRead);
      if (Array.isArray(parsed)) {
        nextRead = parsed.filter((id): id is string => typeof id === "string");
      }
    } catch {
      nextRead = [];
    }
  }
  nextRead = Array.from(
    new Set([...nextRead, ...(notificationSnapshot?.read ?? [])]),
  );
  const items = presented
    .map((n) => ({
      id: n.request.identifier,
      title: n.request.content.title || "Notification",
      body: n.request.content.body || "",
      date: n.date,
      data: n.request.content.data || {},
    }))
    .sort((a, b) => b.date - a.date);
  return { items, read: nextRead };
}

function mapBackendToNotice(item: BackendNotification): Notice {
  return {
    id: item._id || item.id || "",
    title: item.title || "Notification",
    body: item.body || "",
    date: item.createdAt ? new Date(item.createdAt).getTime() : Date.now(),
    data: { route: item.route || "/screens/notifications" },
  };
}

export function useNotifications() {
  const backendItems = useNotificationStore((s) => s.items);
  const backendUnreadCount = useNotificationStore((s) => s.unreadCount);
  const backendLoading = useNotificationStore((s) => s.isLoading);
  const backendRefreshing = useNotificationStore((s) => s.isRefreshing);
  const backendError = useNotificationStore((s) => s.error);
  const notificationsEnabled = useNotificationStore(
    (s) => s.notificationsEnabled,
  );
  const devices = useNotificationStore((s) => s.devices);
  const sendingTest = useNotificationStore((s) => s.sendingTest);
  const lastSyncedAt = useNotificationStore((s) => s.lastSyncedAt);
  const registeredDeviceId = useNotificationStore((s) => s.registeredDeviceId);

  const [health, setHealth] = useState<NotificationHealthSnapshot | null>(null);

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [localItems, setLocalItems] = useState<Notice[]>(
    () => notificationSnapshot?.items ?? [],
  );
  const [localRead, setLocalRead] = useState<string[]>(
    () => notificationSnapshot?.read ?? [],
  );
  const [localInitialLoading, setLocalInitialLoading] = useState(
    () => notificationSnapshot === undefined,
  );
  const [localRefreshing, setLocalRefreshing] = useState(false);
  const [localError, setLocalError] = useState("");
  const [refreshError, setRefreshError] = useState("");
  const inFlight = useRef(false);
  const mounted = useRef(true);
  const hasSnapshot = useRef(notificationSnapshot !== undefined);

  const load = useCallback(async (manualPull = false) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setLocalError("");
    setRefreshError("");

    try {
      const snapshotHealth = await getNotificationHealthSnapshot();
      if (mounted.current) setHealth(snapshotHealth);

      const session = await getAuthSession().catch(() => ({
        status: "unauthenticated" as const,
      }));
      const authed = session.status === "authenticated";
      if (mounted.current) {
        setIsAuthenticated(authed);
      }

      if (authed) {
        await Promise.all([
          useNotificationStore
            .getState()
            .fetchNotifications({ page: 1, limit: 30, refresh: manualPull }),
          useNotificationStore.getState().fetchPreferences(),
          useNotificationStore.getState().fetchRegisteredDevices(),
        ]);
        return;
      }

      if (manualPull && mounted.current) setLocalRefreshing(true);
      const request = notificationRequest ?? fetchLocalNotificationSnapshot();
      notificationRequest = request;
      const snapshot = await request;
      notificationSnapshot = snapshot;
      hasSnapshot.current = true;
      if (mounted.current) {
        setLocalItems(snapshot.items);
        setLocalRead(snapshot.read);
      }
    } catch {
      if (mounted.current) {
        if (hasSnapshot.current) {
          setRefreshError("Could not refresh notifications.");
        } else {
          setLocalError("Could not load notifications.");
        }
      }
    } finally {
      notificationRequest = undefined;
      inFlight.current = false;
      if (mounted.current) {
        setLocalInitialLoading(false);
        if (manualPull) setLocalRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    let active = true;
    void Promise.resolve().then(() => {
      if (active) void load();
    });
    const sub = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active" && mounted.current) {
        void getNotificationHealthSnapshot()
          .then((snap) => {
            if (mounted.current) setHealth(snap);
          })
          .catch(() => {});
      }
    });
    return () => {
      active = false;
      mounted.current = false;
      sub.remove();
    };
  }, [load]);

  useEffect(() => {
    if (!isAuthenticated && hasSnapshot.current) {
      notificationSnapshot = { items: localItems, read: localRead };
    }
  }, [isAuthenticated, localItems, localRead]);

  const items = useMemo(
    () => (isAuthenticated ? backendItems.map(mapBackendToNotice) : localItems),
    [backendItems, isAuthenticated, localItems],
  );

  const read = useMemo(
    () =>
      isAuthenticated
        ? backendItems
            .filter((item) => Boolean(item.readAt))
            .map((item) => item._id || item.id || "")
        : localRead,
    [backendItems, isAuthenticated, localRead],
  );

  const mark = async (id: string) => {
    if (isAuthenticated) {
      await useNotificationStore.getState().markRead(id);
      return;
    }
    const next = Array.from(new Set([...localRead, id]));
    setLocalRead(next);
    await SecureStore.setItemAsync(READ_KEY, JSON.stringify(next));
  };

  const markAll = async () => {
    if (isAuthenticated) {
      await useNotificationStore.getState().markAllRead();
      return;
    }
    const next = Array.from(
      new Set([...localRead, ...localItems.map((item) => item.id)]),
    );
    setLocalRead(next);
    await SecureStore.setItemAsync(READ_KEY, JSON.stringify(next));
  };

  const remove = async (id: string) => {
    if (isAuthenticated) {
      await useNotificationStore.getState().deleteNotification(id);
    }
  };

  const toggleNotifications = async (enabled: boolean) => {
    if (!isAuthenticated) return enabled;
    return useNotificationStore.getState().togglePreferences(enabled);
  };

  const requestPermissionAndRegister = async () => {
    const res = await requestNotificationPermissionFromUser();
    if (!res.granted && !res.canAskAgain) {
      await openNotificationAppSettings();
      return;
    }
    if (res.granted && isAuthenticated) {
      await registerForPushNotificationsAsync().catch(() => {});
      await useNotificationStore.getState().fetchRegisteredDevices();
    }
    const nextHealth = await getNotificationHealthSnapshot();
    if (mounted.current) setHealth(nextHealth);
  };

  const sendTestPush = async () => {
    if (!isAuthenticated) return { sentCount: 0, noActiveDevices: true };
    return useNotificationStore.getState().sendTestNotification();
  };

  const grouped = useMemo(() => {
    const today = new Date().toDateString();
    return {
      today: items.filter(
        (item) => new Date(item.date).toDateString() === today,
      ),
      earlier: items.filter(
        (item) => new Date(item.date).toDateString() !== today,
      ),
    };
  }, [items]);

  return {
    items,
    read,
    unreadCount: isAuthenticated
      ? backendUnreadCount
      : localItems.filter((i) => !localRead.includes(i.id)).length,
    notificationsEnabled,
    devices,
    sendingTest,
    health,
    lastSyncedAt,
    registeredDeviceId,
    isAuthenticated,
    initialLoading: isAuthenticated ? backendLoading : localInitialLoading,
    refreshing: isAuthenticated ? backendRefreshing : localRefreshing,
    error: isAuthenticated ? (backendError ?? "") : localError,
    refreshError,
    grouped,
    load,
    mark,
    markAll,
    remove,
    toggleNotifications,
    sendTestPush,
    requestPermissionAndRegister,
    openAppSettings: openNotificationAppSettings,
  };
}
