import { create } from "zustand";
import {
  deleteNotificationApi,
  getNotificationByIdApi,
  getNotificationPreferencesApi,
  getNotificationsApi,
  getUnreadNotificationCountApi,
  listNotificationDevicesApi,
  markAllNotificationsReadApi,
  markNotificationReadApi,
  sendTestNotificationApi,
  updateNotificationPreferencesApi,
  type BackendNotification,
  type NotificationDeviceRecord,
  type NotificationPagination,
} from "../../services/notifications/notifications.api";

interface NotificationStoreState {
  items: BackendNotification[];
  selectedNotification: BackendNotification | null;
  unreadCount: number;
  pagination: NotificationPagination | null;
  notificationsEnabled: boolean;
  devices: NotificationDeviceRecord[];
  registeredDeviceId: string | null;
  lastSyncedAt: string | null;
  lastRegisteredAt: string | null;
  isLoading: boolean;
  isRefreshing: boolean;
  loadingDevices: boolean;
  sendingTest: boolean;
  error: string | null;

  fetchNotifications: (options?: {
    page?: number;
    limit?: number;
    refresh?: boolean;
    unreadOnly?: boolean;
  }) => Promise<void>;
  fetchNotification: (id: string) => Promise<BackendNotification | null>;
  fetchUnreadCount: () => Promise<number>;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  fetchPreferences: () => Promise<boolean>;
  togglePreferences: (enabled: boolean) => Promise<boolean>;
  fetchRegisteredDevices: () => Promise<NotificationDeviceRecord[]>;
  sendTestNotification: () => Promise<{
    sentCount?: number;
    noActiveDevices?: boolean;
  }>;
  setRegisteredDeviceId: (deviceId: string | null) => void;
  reset: () => void;
}

export const useNotificationStore = create<NotificationStoreState>((set, get) => ({
  items: [],
  selectedNotification: null,
  unreadCount: 0,
  pagination: null,
  notificationsEnabled: true,
  devices: [],
  registeredDeviceId: null,
  lastSyncedAt: null,
  lastRegisteredAt: null,
  isLoading: false,
  isRefreshing: false,
  loadingDevices: false,
  sendingTest: false,
  error: null,

  fetchNotifications: async (options = {}) => {
    const { page = 1, limit = 25, refresh = false, unreadOnly = false } = options;
    set({
      isLoading: !refresh && page === 1 && get().items.length === 0,
      isRefreshing: refresh,
      error: null,
    });

    try {
      const response = await getNotificationsApi({ page, limit, unreadOnly });
      const incoming = response.items ?? [];
      set((state) => {
        const merged =
          page > 1
            ? [
                ...state.items,
                ...incoming.filter(
                  (next) => !state.items.some((prev) => prev._id === next._id),
                ),
              ]
            : incoming;

        return {
          items: merged,
          unreadCount: response.unreadCount ?? 0,
          pagination: response.pagination ?? null,
          lastSyncedAt: new Date().toISOString(),
          isLoading: false,
          isRefreshing: false,
        };
      });
    } catch (err) {
      set({
        isLoading: false,
        isRefreshing: false,
        error:
          err instanceof Error ? err.message : "Failed to load notifications",
      });
    }
  },

  fetchNotification: async (id: string) => {
    try {
      const res = await getNotificationByIdApi(id);
      set({ selectedNotification: res.notification });
      return res.notification;
    } catch {
      return null;
    }
  },

  fetchUnreadCount: async () => {
    try {
      const res = await getUnreadNotificationCountApi();
      const count = res.unreadCount ?? 0;
      set({ unreadCount: count });
      return count;
    } catch {
      return get().unreadCount;
    }
  },

  markRead: async (id: string) => {
    const prevItems = get().items;
    const prevUnread = get().unreadCount;
    const target = prevItems.find((item) => item._id === id);
    const wasUnread = Boolean(target && !target.readAt);

    set({
      items: prevItems.map((item) =>
        item._id === id && !item.readAt
          ? { ...item, readAt: new Date().toISOString() }
          : item,
      ),
      unreadCount: wasUnread ? Math.max(0, prevUnread - 1) : prevUnread,
    });

    try {
      const res = await markNotificationReadApi(id);
      set((state) => ({
        items: state.items.map((item) =>
          item._id === id ? { ...item, ...res.notification } : item,
        ),
      }));
    } catch {
      set({ items: prevItems, unreadCount: prevUnread });
    }
  },

  markAllRead: async () => {
    const prevItems = get().items;
    const prevUnread = get().unreadCount;
    const nowIso = new Date().toISOString();

    set({
      items: prevItems.map((item) =>
        item.readAt ? item : { ...item, readAt: nowIso },
      ),
      unreadCount: 0,
    });

    try {
      await markAllNotificationsReadApi();
    } catch {
      set({ items: prevItems, unreadCount: prevUnread });
    }
  },

  deleteNotification: async (id: string) => {
    const prevItems = get().items;
    const prevUnread = get().unreadCount;
    const target = prevItems.find((item) => item._id === id);
    const wasUnread = Boolean(target && !target.readAt);

    set({
      items: prevItems.filter((item) => item._id !== id),
      unreadCount: wasUnread ? Math.max(0, prevUnread - 1) : prevUnread,
    });

    try {
      await deleteNotificationApi(id);
    } catch {
      set({ items: prevItems, unreadCount: prevUnread });
    }
  },

  fetchPreferences: async () => {
    try {
      const res = await getNotificationPreferencesApi();
      const enabled = res.notifications ?? true;
      set({ notificationsEnabled: enabled });
      return enabled;
    } catch {
      return get().notificationsEnabled;
    }
  },

  togglePreferences: async (enabled: boolean) => {
    const prev = get().notificationsEnabled;
    set({ notificationsEnabled: enabled });
    try {
      const res = await updateNotificationPreferencesApi(enabled);
      const updated = res.notifications ?? enabled;
      set({ notificationsEnabled: updated });
      return updated;
    } catch (err) {
      set({
        notificationsEnabled: prev,
        error:
          err instanceof Error
            ? err.message
            : "Failed to update notification preferences",
      });
      return prev;
    }
  },

  fetchRegisteredDevices: async () => {
    set({ loadingDevices: true });
    try {
      const res = await listNotificationDevicesApi();
      const devices = res.devices ?? [];
      set({ devices, loadingDevices: false });
      return devices;
    } catch {
      set({ loadingDevices: false });
      return get().devices;
    }
  },

  sendTestNotification: async () => {
    set({ sendingTest: true, error: null });
    try {
      const res = await sendTestNotificationApi({
        title: "Finora Test Notification",
        body: "Push notification delivery check from your Finora account.",
        route: "/screens/notifications",
      });
      set({ sendingTest: false });
      await get().fetchNotifications({ refresh: true });
      return {
        sentCount: res.sentCount,
        noActiveDevices: res.noActiveDevices,
      };
    } catch (err) {
      set({
        sendingTest: false,
        error:
          err instanceof Error
            ? err.message
            : "Failed to send test notification",
      });
      throw err;
    }
  },

  setRegisteredDeviceId: (deviceId: string | null) => {
    set({
      registeredDeviceId: deviceId,
      lastRegisteredAt: deviceId ? new Date().toISOString() : null,
    });
  },

  reset: () => {
    set({
      items: [],
      selectedNotification: null,
      unreadCount: 0,
      pagination: null,
      notificationsEnabled: true,
      devices: [],
      registeredDeviceId: null,
      lastSyncedAt: null,
      lastRegisteredAt: null,
      isLoading: false,
      isRefreshing: false,
      loadingDevices: false,
      sendingTest: false,
      error: null,
    });
  },
}));
