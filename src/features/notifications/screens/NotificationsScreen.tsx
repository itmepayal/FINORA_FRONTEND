import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from "react-native";
import { router } from "expo-router";
import { Bell, Trash2 } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { useFeedback } from "../../../components/FeedbackProvider";
import { Action, Card, Screen } from "../../../components/ui";
import { C, Header, styles, type Notice } from "../../../components/shared/UtilityScreenShared";
import { useNotifications } from "../useNotifications";
import { resolveNotificationRoute } from "../../../services/notifications/pushNotifications.service";
import { colors, spacing } from "../../../theme";

export function NotificationsScreen() {
  const { toast } = useFeedback();
  const {
    items,
    read,
    unreadCount,
    notificationsEnabled,
    devices,
    sendingTest,
    health,
    lastSyncedAt,
    registeredDeviceId,
    isAuthenticated,
    initialLoading,
    refreshing,
    error,
    refreshError,
    grouped,
    load,
    mark,
    markAll,
    remove,
    toggleNotifications,
    sendTestPush,
    requestPermissionAndRegister,
    openAppSettings,
  } = useNotifications();

  const handleSendTest = async () => {
    try {
      const res = await sendTestPush();
      if (res.noActiveDevices || !res.sentCount) {
        toast.info("Notification saved in history. No active push token registered on this build.");
      } else {
        toast.success(`Test push sent to ${res.sentCount} device(s)`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send test notification.");
    }
  };

  const open = (notification: Notice) => {
    void mark(notification.id);
    const target = resolveNotificationRoute(notification.data);
    if (target && target !== "/screens/notifications") {
      router.push(target as never);
    }
  };

  const refreshControl = (
    <RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} colors={[C.primary]} progressBackgroundColor={C.background} tintColor={C.primary} />
  );

  return (
    <Screen scroll={false}>
      <View style={screenStyles.container}>
        <Header title="Notifications" />
        {isAuthenticated ? (
          <>
            <Card style={screenStyles.prefCard}>
              <View style={screenStyles.prefTextWrap}>
                <Text style={styles.noticeTitle}>Push alerts</Text>
                <Text style={styles.noticeBody}>
                  Receive bill reminders, budget alerts, and account updates
                </Text>
              </View>
              <Switch
                value={notificationsEnabled}
                onValueChange={(value) => void toggleNotifications(value)}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={colors.text}
              />
            </Card>
            <Card style={screenStyles.prefCard}>
              <View style={screenStyles.prefTextWrap}>
                <Text style={styles.noticeTitle}>
                  Registered devices ({devices.length})
                </Text>
                <Text style={styles.noticeBody}>
                  {devices.length > 0
                    ? devices
                        .slice(0, 2)
                        .map((d) => `${d.platform} (${d.provider.toUpperCase()})`)
                        .join(", ")
                    : "No push token registered (use EAS dev build for FCM)"}
                </Text>
              </View>
              <Action
                title={sendingTest ? "Sending..." : "Test push"}
                secondary
                disabled={sendingTest}
                onPress={() => void handleSendTest()}
              />
            </Card>
            {health ? (
              <Card style={screenStyles.healthCard}>
                <Text style={styles.noticeTitle}>Notification health</Text>
                <Text style={styles.noticeBody}>
                  Permission:{" "}
                  {health.permissionStatus === "granted"
                    ? "Granted"
                    : health.canAskAgain
                      ? "Permission required"
                      : "Blocked in Android settings"}
                  {" · "}
                  {registeredDeviceId || devices.length > 0
                    ? "Device registered"
                    : health.isExpoGo
                      ? "Expo Go (use EAS dev build for FCM)"
                      : "Device not registered"}
                </Text>
                <Text style={styles.noticeBody}>{health.oemGuidance}</Text>
                {lastSyncedAt ? (
                  <Text style={styles.noticeDate}>
                    Last synced:{" "}
                    {new Date(lastSyncedAt).toLocaleTimeString([], {
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </Text>
                ) : null}
                <View style={screenStyles.healthActions}>
                  {health.permissionStatus !== "granted" ? (
                    <Action
                      title={
                        health.canAskAgain
                          ? "Enable notifications"
                          : "Open Android settings"
                      }
                      secondary
                      onPress={() => void requestPermissionAndRegister()}
                    />
                  ) : (
                    <Action
                      title="Android settings"
                      secondary
                      onPress={() => void openAppSettings()}
                    />
                  )}
                </View>
              </Card>
            ) : null}
          </>
        ) : null}
        <ScrollView style={screenStyles.list} contentContainerStyle={screenStyles.listContent} showsVerticalScrollIndicator={false} refreshControl={refreshControl}>
          {initialLoading ? null : error ? (
            <View style={screenStyles.stateContent}>
              <Text style={styles.mutedCenter}>{error}</Text>
              <Action title="Retry" onPress={() => void load()} />
            </View>
          ) : items.length === 0 ? (
            <View style={styles.emptyWrap}>
              {refreshError ? (
                <>
                  <Text style={styles.mutedCenter}>{refreshError}</Text>
                  <Action title="Retry" onPress={() => void load()} />
                </>
              ) : null}
              <View style={styles.bigIcon}><Bell size={32} color={C.primary} /></View>
              <Text style={styles.h2}>No notifications</Text>
              <Text style={styles.mutedCenter}>Your financial alerts, bill reminders, and security updates will appear here.</Text>
            </View>
          ) : (
            <View style={screenStyles.contentGroup}>
              {refreshError ? <Text style={screenStyles.refreshError}>{refreshError}</Text> : null}
              {([["Today", grouped.today], ["Earlier", grouped.earlier]] as const).map(([label, list]) =>
                list.length > 0 ? (
                  <View key={label} style={screenStyles.section}>
                    <Text style={styles.section}>{label}</Text>
                    {list.map((notification) => (
                      <Pressable
                        key={notification.id}
                        onPress={() => open(notification)}
                        onLongPress={() => void mark(notification.id)}
                        accessibilityRole="button"
                        accessibilityLabel={`${notification.title}. ${read.includes(notification.id) ? "Read" : "Unread"}`}
                      >
                        <Card style={!read.includes(notification.id) ? { ...styles.notice, ...styles.unread } : styles.notice}>
                          <View style={styles.noticeIcon}><Bell size={16} color={C.primary} /></View>
                          <View style={screenStyles.noticeContent}>
                            <Text style={styles.noticeTitle}>{notification.title}</Text>
                            <Text style={styles.noticeBody}>{notification.body}</Text>
                            <Text style={styles.noticeDate}>{new Date(notification.date).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</Text>
                          </View>
                          {!read.includes(notification.id) ? <View style={styles.unreadDot} /> : null}
                          {isAuthenticated ? (
                            <Pressable
                              onPress={() => void remove(notification.id)}
                              hitSlop={8}
                              accessibilityRole="button"
                              accessibilityLabel={`Delete ${notification.title}`}
                            >
                              <Trash2 size={16} color={colors.textMuted} />
                            </Pressable>
                          ) : null}
                        </Card>
                      </Pressable>
                    ))}
                  </View>
                ) : null,
              )}
              {unreadCount > 0 ? (
                <Action title="Mark all as read" secondary onPress={() => void markAll()} />
              ) : null}
            </View>
          )}
        </ScrollView>
      </View>
    </Screen>
  );
}

const screenStyles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  list: { flex: 1 },
  listContent: { flexGrow: 1, gap: spacing.md, paddingBottom: spacing.lg },
  contentGroup: { gap: spacing.md },
  section: { gap: spacing.sm },
  noticeContent: { flex: 1, minWidth: 0 },
  stateContent: { flex: 1, justifyContent: "center", gap: spacing.md },
  refreshError: { color: colors.warning, paddingHorizontal: spacing.xs },
  prefCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  prefTextWrap: { flex: 1, minWidth: 0 },
  healthCard: { gap: spacing.xs, marginBottom: spacing.md },
  healthActions: { marginTop: spacing.xs },
});
