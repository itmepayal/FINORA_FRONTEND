import { useMemo, useState } from "react";
import { View } from "react-native";
import { CalendarDays, Plus } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Action, Card, Chip, FormInput, Screen, Title } from "../../../components/ui";
import { useFeedback } from "../../../components/FeedbackProvider";
import { formatCurrency, useTransactions, type Bill } from "../../../store/transactions";
import { colors } from "../../../theme";
import { formatFinancialAmount } from "../../../utils/financial-display";
import { dateAfterDays, formatDate, IconButton, parseMoney, Sheet } from "../../../components/shared/ManagementScreenShared";
import { FinancialCalendar, type FinancialCalendarMarker } from "../../../components/shared/FinancialCalendar";
import { STATUS_COLORS, styles } from "../calendarStyles";
import { CalendarEventCard } from "../components/CalendarEventCard";

export function FinancialCalendarScreen() {
  const hideBalance = useTransactions((state) => state.preferences.hideBalance);
  const money = (amount: number) => formatFinancialAmount(amount, hideBalance, formatCurrency);
  const bills = useTransactions((state) => state.bills);
  const liabilities = useTransactions((state) => state.liabilities);
  const accounts = useTransactions((state) => state.accounts);
  const addBill = useTransactions((state) => state.addBill);
  const updateBill = useTransactions((state) => state.updateBill);
  const removeBill = useTransactions((state) => state.removeBill);
  const markBillPaid = useTransactions((state) => state.markBillPaid);
  const { showMessage, showConfirm } = useFeedback();

  const [month, setMonth] = useState(() => { const now = new Date(); return new Date(now.getFullYear(), now.getMonth(), 1); });
  const [selectedDate, setSelectedDate] = useState(() => formatDate(new Date()));
  const [editing, setEditing] = useState<Bill | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState(() => dateAfterDays(3));
  const [isSubscription, setIsSubscription] = useState(false);
  const [accountId, setAccountId] = useState(accounts.find((a) => a.primary)?.id ?? accounts[0]?.id ?? "");

  const allEvents = useMemo(() => [
    ...bills.map((bill) => ({ id: bill.id, name: bill.name, date: bill.dueDate, amount: bill.amount, status: bill.status === "paid" ? "Paid" : "Upcoming", kind: bill.subscription ? "Subscription" : /loan|emi/i.test(bill.name) ? "EMI" : "Bill", bill })),
    ...liabilities.filter((i) => i.type.toLowerCase().includes("credit") && i.dueDate).map((i) => ({ id: i.id, name: "Credit card payment", date: i.dueDate!, amount: i.balance, status: "Upcoming", kind: "Bill", bill: null as Bill | null })),
  ], [bills, liabilities]);

  const today = formatDate(new Date());
  const statusOf = (event: (typeof allEvents)[number]) => (event.status === "Paid" ? "Paid" : event.date < today ? "Overdue" : "Upcoming") as keyof typeof STATUS_COLORS;
  const eventsOnDate = allEvents.filter((event) => event.date === selectedDate);
  const monthEvents = allEvents.filter((event) => event.date.startsWith(formatDate(month).slice(0, 7)));

  const calendarMarkers = useMemo(() => {
    const result = new Map<string, FinancialCalendarMarker[]>();
    allEvents.forEach((event) => {
      const markers = result.get(event.date) ?? [];
      const status = event.status === "Paid" ? "Paid" : event.date < today ? "Overdue" : "Upcoming";
      markers.push({ id: `${event.kind}-${event.id}`, color: STATUS_COLORS[status] });
      result.set(event.date, markers);
    });
    return result;
  }, [allEvents, today]);

  const totalOf = (paid: boolean) => monthEvents.filter((e) => (e.status === "Paid") === paid).reduce((sum, e) => sum + e.amount, 0);
  const payAccountId = (accounts.find((a) => a.id === accountId) ?? accounts.find((a) => a.primary) ?? accounts[0])?.id ?? "";
  const goToToday = () => { const now = new Date(); setMonth(new Date(now.getFullYear(), now.getMonth(), 1)); setSelectedDate(formatDate(now)); };
  const changeMonth = (delta: number) => {
    const next = new Date(month.getFullYear(), month.getMonth() + delta, 1);
    const day = Math.min(Number(selectedDate.slice(8, 10)), new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate());
    setMonth(next); setSelectedDate(formatDate(new Date(next.getFullYear(), next.getMonth(), day)));
  };
  const openBill = (bill?: Bill) => { setEditing(bill ?? null); setName(bill?.name ?? ""); setAmount(bill ? String(bill.amount) : ""); setDueDate(bill?.dueDate ?? selectedDate); setIsSubscription(bill?.subscription ?? false); setFormOpen(true); };
  const saveBill = () => {
    const value = parseMoney(amount);
    const parsedDate = new Date(`${dueDate}T00:00:00`);
    if (!name.trim() || !Number.isFinite(value) || value <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate) || formatDate(parsedDate) !== dueDate) {
      showMessage({ title: "Check event details", message: "Enter an event name, a positive amount, and a valid date in YYYY-MM-DD format.", variant: "warning" });
      return;
    }
    const values = { name: name.trim(), amount: value, dueDate, status: editing?.status ?? ("upcoming" as const), subscription: isSubscription, recurrence: editing?.recurrence ?? ("once" as const), reminderDays: editing?.reminderDays ?? 1, account: editing?.account };
    if (editing) updateBill(editing.id, values); else addBill(values);
    setSelectedDate(dueDate); setMonth(new Date(Number(dueDate.slice(0, 4)), Number(dueDate.slice(5, 7)) - 1, 1)); setFormOpen(false);
    showMessage({ title: editing ? "Calendar event updated" : "Reminder saved", message: "The event is saved on this device and appears in your Finora calendar. No payment was made.", variant: "success" });
  };

  return (
    <Screen>
      <Title title="Calendar" back fallback="/(tabs)" right={<IconButton label="Add calendar event" onPress={() => openBill()}><Plus size={20} color={colors.primary} /></IconButton>} />
      <View style={styles.summaryRow}>
        <View style={styles.summaryBox}><Text style={styles.muted}>Due this month</Text><Text style={[styles.summaryValue, { color: STATUS_COLORS.Upcoming }]}>{money(totalOf(false))}</Text></View>
        <View style={styles.summaryBox}><Text style={styles.muted}>Paid this month</Text><Text style={[styles.summaryValue, { color: STATUS_COLORS.Paid }]}>{money(totalOf(true))}</Text></View>
      </View>
      <FinancialCalendar month={month} selectedDate={selectedDate} today={today} markers={calendarMarkers} onSelectDate={setSelectedDate} onToday={goToToday} onMonthChange={changeMonth} />
      <View>
        <Text style={styles.sectionTitle}>{new Date(`${selectedDate}T00:00:00`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</Text>
        <Text style={styles.muted}>{eventsOnDate.length ? `${eventsOnDate.length} financial event${eventsOnDate.length > 1 ? "s" : ""}` : "No financial events"}</Text>
      </View>
      {eventsOnDate.some((e) => e.bill && e.bill.status !== "paid") && accounts.length > 1 ? (
        <View style={styles.chipRow}>{accounts.map((a) => <Chip key={a.id} text={`Pay from ${a.name}`} active={a.id === payAccountId} onPress={() => setAccountId(a.id)} />)}</View>
      ) : null}
      {eventsOnDate.length ? eventsOnDate.map((event) => (
        <CalendarEventCard
          key={`${event.kind}-${event.id}`}
          event={event}
          status={statusOf(event)}
          amountText={money(event.amount)}
          onMarkPaid={() => showConfirm({
            title: "Record this bill as paid?", message: "This records a manual payment in Finora and updates the selected account. Finora does not initiate payment.", confirmText: "Record paid",
            onConfirm: () => {
              if (!markBillPaid(event.bill!.id, payAccountId)) showMessage({ title: "Couldn’t record payment", message: "Select an account with enough available balance.", variant: "warning" });
              else showMessage({ title: "Bill marked paid", message: "A local expense record was saved. Finora did not initiate payment.", variant: "success" });
            },
          })}
          onEdit={() => openBill(event.bill!)}
          onToggleReminder={() => {
            updateBill(event.bill!.id, { ...event.bill!, reminderDays: event.bill!.reminderDays === 0 ? 1 : 0 });
            showMessage({ title: event.bill!.reminderDays === 0 ? "Reminder enabled" : "Reminder cleared", message: "The reminder preference is saved. Enable device notifications in Settings to receive bill alerts.", variant: "info" });
          }}
          onDelete={() => showConfirm({ title: "Delete event?", message: "This removes the event from this device.", destructive: true, confirmText: "Delete", onConfirm: () => removeBill(event.bill!.id) })}
        />
      )) : (
        <Card style={styles.emptyCard}><CalendarDays size={28} color={colors.textMuted} /><Text style={styles.eventName}>Nothing scheduled</Text><Text style={styles.muted}>Add a bill or reminder for this date.</Text></Card>
      )}
      <Action title="Add reminder" onPress={() => openBill()} />
      <Sheet visible={formOpen} title={editing ? "Edit event" : "Add financial event"} onClose={() => setFormOpen(false)}>
        <FormInput label="Event name" value={name} onChangeText={setName} placeholder="Electricity bill" />
        <FormInput label="Amount (INR)" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" secureTextEntry={hideBalance} placeholder="1200" />
        <FormInput label="Date (YYYY-MM-DD)" value={dueDate} onChangeText={setDueDate} placeholder={dateAfterDays(3)} />
        <View style={styles.chipRow}><Chip text="Bill" active={!isSubscription} onPress={() => setIsSubscription(false)} /><Chip text="Subscription" active={isSubscription} onPress={() => setIsSubscription(true)} /></View>
        <Text style={styles.muted}>Reminders are saved in Finora; device notification delivery is not configured.</Text>
        <Action title={editing ? "Save event" : "Add event"} onPress={saveBill} />
      </Sheet>
    </Screen>
  );
}
