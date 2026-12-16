import { Pressable, View } from "react-native";
import { Bell, BellOff, Check, CreditCard, Pencil, ReceiptText, Repeat, Trash2, type LucideIcon } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Card } from "../../../components/ui";
import type { Bill } from "../../../store/transactions";
import { colors } from "../../../theme";
import { STATUS_COLORS, styles } from "../calendarStyles";

export type CalendarEvent = {
  id: string;
  name: string;
  date: string;
  amount: number;
  status: string;
  kind: string;
  bill: Bill | null;
};

export function CalendarEventCard({
  event,
  status,
  amountText,
  onMarkPaid,
  onEdit,
  onToggleReminder,
  onDelete,
}: {
  event: CalendarEvent;
  status: keyof typeof STATUS_COLORS;
  amountText: string;
  onMarkPaid: () => void;
  onEdit: () => void;
  onToggleReminder: () => void;
  onDelete: () => void;
}) {
  const color = STATUS_COLORS[status];
  const KindIcon = !event.bill ? CreditCard : event.kind === "Subscription" ? Repeat : ReceiptText;

  return (
    <Card style={styles.eventCard}>
      <View style={styles.eventRow}>
        <View style={[styles.eventIcon, { backgroundColor: `${color}1F` }]}>
          <KindIcon size={19} color={color} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.eventName} numberOfLines={1}>{event.name}</Text>
          <Text style={styles.muted}>{event.kind}</Text>
        </View>
        <View style={styles.amountColumn}>
          <Text style={styles.eventName}>{amountText}</Text>
          <View style={[styles.badge, { backgroundColor: `${color}1F` }]}>
            <Text style={[styles.badgeText, { color }]}>{status}</Text>
          </View>
        </View>
      </View>
      {event.bill ? (
        <View style={styles.actions}>
          {event.bill.status !== "paid" ? (
            <Pressable accessibilityRole="button" onPress={onMarkPaid} style={({ pressed }) => [styles.payButton, pressed && styles.pressed]}>
              <Check size={17} color={colors.onPrimary} />
              <Text style={styles.payText}>Mark paid</Text>
            </Pressable>
          ) : null}
          <View style={styles.actionRow}>
            <ActionButton icon={Pencil} label="Edit" onPress={onEdit} />
            <ActionButton
              icon={event.bill.reminderDays === 0 ? BellOff : Bell}
              label={event.bill.reminderDays === 0 ? "Set reminder" : "Reminder on"}
              onPress={onToggleReminder}
            />
            <ActionButton icon={Trash2} label="Delete" color={STATUS_COLORS.Overdue} onPress={onDelete} />
          </View>
        </View>
      ) : null}
    </Card>
  );
}

function ActionButton({ icon: Icon, label, onPress, color = colors.text }: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  color?: string;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.actionButton, pressed && styles.pressed]}>
      <Icon size={15} color={color} />
      <Text style={[styles.actionText, { color }]} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}
