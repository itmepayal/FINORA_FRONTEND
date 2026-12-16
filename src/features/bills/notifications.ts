import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { Platform } from "react-native";
import type { Bill } from "../../store/transactions";

const BILL_REMINDER_CHANNEL = "bill-reminders";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

let reconciliation = Promise.resolve();

export async function requestBillReminderPermission() {
  if (Platform.OS === "web") {
    throw new Error("Device bill reminders are available in the iOS and Android app.");
  }
  await Notifications.setNotificationChannelAsync(BILL_REMINDER_CHANNEL, {
    name: "Bill reminders",
    description: "Reminders for bills you add to Finora",
    importance: AndroidImportance.DEFAULT,
  });
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return current;
  return Notifications.requestPermissionsAsync();
}

function getReminderDate(bill: Bill) {
  const [year, month, day] = bill.dueDate.slice(0, 10).split("-").map(Number);
  if (!year || !month || !day) return null;
  const due = new Date(year, month - 1, day, 9, 0, 0, 0);
  if (due.getFullYear() !== year || due.getMonth() !== month - 1 || due.getDate() !== day) return null;
  due.setDate(due.getDate() - bill.reminderDays);
  return due;
}

export function reconcileBillReminders(bills: Bill[], enabled: boolean) {
  if (Platform.OS === "web") return Promise.resolve();
  reconciliation = reconciliation
    .catch(() => undefined)
    .then(async () => {
      const scheduled = await Notifications.getAllScheduledNotificationsAsync();
      const existing = scheduled.filter(
        (notification) => notification.content.data?.kind === "finora-bill-reminder",
      );
      for (const notification of existing) {
        await Notifications.cancelScheduledNotificationAsync(notification.identifier);
      }

      if (!enabled) return;
      const permission = await Notifications.getPermissionsAsync();
      if (!permission.granted) return;

      await Notifications.setNotificationChannelAsync(BILL_REMINDER_CHANNEL, {
        name: "Bill reminders",
        description: "Reminders for bills you add to Finora",
        importance: AndroidImportance.DEFAULT,
      });

      for (const bill of bills) {
        if (bill.status !== "upcoming") continue;
        const date = getReminderDate(bill);
        if (!date || date.getTime() <= Date.now()) continue;
        await Notifications.scheduleNotificationAsync({
          content: {
            title: "Bill reminder",
            body: `${bill.name} is due ${bill.dueDate}.`,
            data: { kind: "finora-bill-reminder", billId: bill.id, route: "/screens/bills" },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date,
            ...(Platform.OS === "android" ? { channelId: BILL_REMINDER_CHANNEL } : {}),
          },
        });
      }
    });
  return reconciliation;
}
