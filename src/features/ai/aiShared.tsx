import type { ReactNode } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { SairaText as Text } from "../../components/SairaText";
import { Card, Title } from "../../components/ui";
import { formatFinancialAmount } from "../../utils/financial-display";
import { formatCurrency, transactionType, useTransactions, type Transaction } from "../../store/transactions";
import { colors } from "../../theme";
import { styles } from "./aiStyles";

export const open = (path: string) => router.push(path as never);
export const isExpense = (item: Transaction) => transactionType(item) === "expense";
export const absAmount = (item: Transaction) => Math.abs(item.amount);
export const currentMonth = (date: Date, reference = new Date()) =>
  date.getFullYear() === reference.getFullYear() && date.getMonth() === reference.getMonth();
export const monthKey = (date: Date) => `${date.getFullYear()}-${date.getMonth()}`;

export function useMoney() {
  const hideBalance = useTransactions((state) => state.preferences.hideBalance);
  return (value: number) => formatFinancialAmount(value, hideBalance, formatCurrency);
}

export function monthExpenses(transactions: Transaction[], date: Date) {
  return transactions.filter((item) => isExpense(item) && currentMonth(new Date(item.date), date));
}

export function Header({ title }: { title: string }) {
  return <Title title={title} back fallback="/(tabs)" />;
}

export type Tone = "primary" | "warning" | "danger";

export function toneColor(tone: Tone) {
  if (tone === "warning") return colors.warning;
  if (tone === "danger") return colors.expense;
  return colors.primary;
}

export function IconBadge({ icon, tone = "primary", size = 44 }: { icon: ReactNode; tone?: Tone; size?: number }) {
  const tint = toneColor(tone);
  return (
    <View style={[styles.iconBadge, { width: size, height: size, borderRadius: size / 2, borderColor: tint }]}>
      {icon}
    </View>
  );
}

export function SectionHeader({ title, hint }: { title: string; hint?: string }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {hint ? <Text style={styles.muted}>{hint}</Text> : null}
    </View>
  );
}

export function Pill({ text, tone = "primary" }: { text: string; tone?: Tone }) {
  const tint = toneColor(tone);
  return (
    <View style={[styles.pill, { borderColor: tint }]}>
      <View style={[styles.pillDot, { backgroundColor: tint }]} />
      <Text style={[styles.pillText, { color: tint }]}>{text}</Text>
    </View>
  );
}

export function StatTile({ label, value, tone }: { label: string; value: string; tone?: Tone }) {
  return (
    <View style={styles.statTile}>
      <Text style={styles.muted}>{label}</Text>
      <Text style={[styles.statValue, tone ? { color: toneColor(tone) } : null]}>{value}</Text>
    </View>
  );
}

export function InfoNote({ icon, text, tone = "primary" }: { icon: ReactNode; text: string; tone?: Tone }) {
  return (
    <Card style={styles.infoNote}>
      <IconBadge icon={icon} tone={tone} size={36} />
      <Text style={[styles.body, styles.flex]}>{text}</Text>
    </Card>
  );
}
