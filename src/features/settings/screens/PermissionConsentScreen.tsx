import { SairaText as Text } from "../../../components/SairaText";import { useCallback, useEffect, useState } from "react";import { Platform, Pressable, View } from "react-native";import { Bell } from "lucide-react-native";import { Action, Card, Screen, Title } from "../../../components/ui";import { useFeedback } from "../../../components/FeedbackProvider";import { useTransactions } from "../../../store/transactions";import { colors } from "../../../theme";import { safeBack } from "../../../utils/navigation";import * as Notifications from "expo-notifications";import { requestBillReminderPermission } from "../../bills/notifications";import { styles } from "../../../components/shared/ManagementScreenShared";



export function PermissionConsentScreen() {
  const { showMessage } = useFeedback();
  const setPreference = useTransactions((state) => state.setPreference);
  const remindersEnabled = useTransactions(
    (state) => state.preferences.notifications,
  );
  const [permissionStatus, setPermissionStatus] = useState(
    "Checking device permission…",
  );
  const refreshPermission = useCallback(async () => {
    try {
      if (Platform.OS === "web") {
        setPermissionStatus(
          "Device bill reminders are available in the iOS and Android app.",
        );
        return false;
      }
      const permission = await Notifications.getPermissionsAsync();
      setPermissionStatus(
        permission.granted
          ? "Notifications are allowed on this device."
          : permission.status === "denied"
            ? "Notifications are blocked in device settings."
            : "Notifications have not been allowed yet.",
      );
      if (!permission.granted) setPreference("notifications", false);
      return permission.granted;
    } catch {
      setPermissionStatus("Could not read notification permission status.");
      return false;
    }
  }, [setPreference]);
  useEffect(() => {
    const handle = setTimeout(() => void refreshPermission(), 0);
    return () => clearTimeout(handle);
  }, [refreshPermission]);
  const enableReminders = async () => {
    if (Platform.OS === "web") {
      showMessage({
        title: "Device reminders unavailable",
        message: "Use the iOS or Android app to schedule bill reminders.",
        variant: "info",
      });
      return;
    }
    try {
      const permission = await requestBillReminderPermission();
      setPreference("notifications", permission.granted);
      setPermissionStatus(
        permission.granted
          ? "Notifications are allowed on this device. Bill reminders are enabled."
          : "Permission was not granted. Bill reminders remain off.",
      );
    } catch {
      setPreference("notifications", false);
      showMessage({
        title: "Couldn’t enable reminders",
        message:
          "Check notification permission in your device settings and try again.",
        variant: "warning",
      });
    }
  };
  return (
    <Screen>
      <Title title="Notifications" back fallback="/screens/profile" />
      <View style={styles.permissionHero}>
        <View style={styles.bellCircle}>
          <Bell size={34} color={colors.primary} />
        </View>
        <Text
          style={[styles.sectionTitle, { textAlign: "center", fontSize: 20 }]}
        >
          Bill reminders on your device?
        </Text>
        <Text style={[styles.muted, { textAlign: "center" }]}>
          Allow Finora to remind you about bills you add. Reminders are
          scheduled on this device and do not read bank messages or initiate
          payments.
        </Text>
      </View>
      <Card>
        <Text style={styles.bodyMedium}>Device permission status</Text>
        <Text style={styles.muted}>
          {permissionStatus} Android notification access does not grant access
          to bank or UPI notifications. Finora does not request SMS or
          notification listener access.
        </Text>
      </Card>
      <Action
        title="Allow bill reminders"
        onPress={() => void enableReminders()}
      />
      {remindersEnabled ? (
        <Action
          title="Turn off bill reminders"
          secondary
          onPress={() => setPreference("notifications", false)}
        />
      ) : null}
      <Action
        title="Refresh permission status"
        secondary
        onPress={() => void refreshPermission()}
      />
      <Action
        title="Not now"
        secondary
        onPress={() => safeBack("/screens/profile")}
      />
      <Pressable
        onPress={() =>
          showMessage({
            title: "Privacy details",
            message:
              "Finora schedules local reminders only for bills you create. It does not access messages, UPI activity, or other apps.",
            variant: "info",
          })
        }
      >
        <Text style={[styles.link, { textAlign: "center" }]}>
          Learn about privacy
        </Text>
      </Pressable>
    </Screen>
  );
}
