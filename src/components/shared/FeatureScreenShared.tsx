import { SairaText as Text } from "../SairaText";import { StyleSheet, View } from "react-native";import { Banknote, Landmark, Laptop, Plane, ShieldCheck, Target, Wallet } from "lucide-react-native";import { Chip } from "../ui";import { type FinanceAccount } from "../../store/transactions";import { colors, gradients, radius, spacing, typography } from "../../theme";
export { IconButton, Sheet } from "./ModalPrimitives";


export const todayIso = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

export const parseMoney = (value: string) => Number(value.replace(/,/g, ""));

export const isPositive = (value: string) => Number.isFinite(parseMoney(value)) && parseMoney(value) > 0;

export const dateLabel = (value: string) => {
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return `${date.getDate()} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][date.getMonth()]}`;
};

export const accountIcon = (kind: FinanceAccount["kind"]) => kind === "savings" ? "bank" : kind === "wallet" ? "wallet" : "cash";


export function AccountKindIcon({ kind, color = colors.primary, size = 20 }: { kind: FinanceAccount["kind"]; color?: string; size?: number }) {
  const Icon = kind === "savings" ? Landmark : kind === "wallet" ? Wallet : Banknote;
  return <Icon size={size} color={color} strokeWidth={1.9} />;
}


export function GoalKindIcon({ name }: { name: string }) {
  const normalized = name.toLowerCase();
  const Icon = normalized.includes("emergency") ? ShieldCheck : normalized.includes("laptop") ? Laptop : normalized.includes("europe") || normalized.includes("travel") ? Plane : Target;
  return <Icon size={20} color={colors.primary} strokeWidth={1.9} />;
}


export function AccountPicker({ accounts, selectedId, onSelect }: { accounts: FinanceAccount[]; selectedId: string; onSelect: (id: string) => void }) {
  if (accounts.length === 0) return <Text style={styles.muted}>Add an account before continuing.</Text>;
  return <View style={styles.pickerList}>{accounts.map((account) => <Chip key={account.id} text={account.name} active={selectedId === account.id} onPress={() => onSelect(account.id)}/>)}</View>;
}


export const styles = StyleSheet.create({
  muted: { color: colors.textMuted, ...typography.body }, caption: { color: colors.textMuted, ...typography.caption }, fieldLabel: { color: colors.textSecondary, ...typography.bodyMedium },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.md }, rowStart: { flexDirection: "row", alignItems: "center", gap: spacing.md, flex: 1 }, actionRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  summaryCard: { backgroundColor: gradients.card[0], borderRadius: radius.card, padding: spacing.lg, gap: spacing.xs, borderWidth: 1, borderColor: colors.borderSubtle }, summaryLabel: { color: colors.textSecondary, ...typography.caption }, summaryAmount: { color: colors.text, ...typography.display }, summarySub: { color: colors.textMuted, ...typography.caption }, sectionHeading: { color: colors.text, ...typography.heading }, cardTitle: { color: colors.text, ...typography.bodyMedium }, billAmount: { color: colors.text, ...typography.bodyMedium }, percent: { color: colors.textSecondary, ...typography.bodyMedium },
  goalIcon: { width: 44, height: 44, borderRadius: radius.md, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" }, emoji: { fontSize: 20 }, goalTip: { color: colors.textSecondary, ...typography.caption, backgroundColor: colors.cardElevated, borderRadius: radius.md, padding: spacing.md }, inlineAction: { flexDirection: "row", alignItems: "center", gap: 5, minHeight: 36, paddingHorizontal: spacing.sm }, inlineActionText: { color: colors.textSecondary, ...typography.caption },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs }, pickerList: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs }, reminderCard: { flexDirection: "row", alignItems: "center" }, reminderText: { color: colors.textSecondary, ...typography.caption },
  cameraFrame: { height: 320, borderRadius: radius.card, overflow: "hidden", backgroundColor: colors.cardNeutral, borderWidth: 1, borderColor: colors.borderActive, alignItems: "center", justifyContent: "center" }, scanFrame: { width: "78%", height: "65%", borderWidth: 2, borderColor: colors.primary, borderRadius: radius.md }, receiptImage: { width: "100%", height: "100%" }, cameraPrompt: { alignItems: "center" },
  assistantIntro: { alignItems: "center", paddingVertical: spacing.xl }, chatBubble: { alignSelf: "flex-start", maxWidth: "90%", backgroundColor: colors.cardElevated, padding: spacing.md, borderRadius: radius.card }, userBubble: { alignSelf: "flex-end", maxWidth: "90%", backgroundColor: colors.primary, padding: spacing.md, borderRadius: radius.card }, userBubbleText: { color: colors.onPrimary, ...typography.body }, wealthHero: { backgroundColor: gradients.card[0], borderRadius: radius.card, padding: spacing.xl, borderWidth: 1, borderColor: colors.borderSubtle, gap: spacing.xs }, wealthAmount: { color: colors.text, ...typography.display }, twoColumn: { flexDirection: "row", gap: spacing.sm }, metricCard: { flex: 1 }, metricAmount: { color: colors.primary, ...typography.heading },
});
