import { useCallback, useEffect, useState } from "react";
import { Pressable, Share, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import {
  ArrowDownLeft, ArrowLeftRight, ArrowRight, ArrowUpRight, CalendarDays, Clock3,
  CreditCard, FileText, Hash, Paperclip, Pencil, Share2, Tag, Trash2, Wallet,
} from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Action, Card, EmptyState, FormInput, Screen, Title } from "../../../components/ui";
import { CategoryIcon } from "../../../components/ui/CategoryIcon";
import { useFeedback } from "../../../components/FeedbackProvider";
import { Sheet, styles as shared } from "../../../components/shared/FeatureScreenShared";
import { formatCurrency, transactionType, useTransactions } from "../../../store/transactions";
import { useTransactionStore } from "../../../store/transaction/transaction.store";
import { useAttachmentStore } from "../../../store/attachments/attachments.store";
import { TransactionReceiptsSection } from "../components/TransactionReceiptsSection";
import {
  getLedgerTransactionLabel,
  isSystemLedgerTransaction,
  resolveOrCreateCategoryId,
} from "../../../services/transaction/transaction.service";
import { getAuthSession } from "../../auth/services/authSession.service";
import { colors, gradients } from "../../../theme";
import { safeBack } from "../../../utils/navigation";
import { transactionAmountColor } from "../../../utils/transaction-presentation";
import { formatFinancialAmount } from "../../../utils/financial-display";
import { transactionDetailStyles as styles } from "../transactionDetailStyles";
import { DetailRow, formatDateParts, shortId, TransactionDetailSkeleton } from "../components/TransactionDetailParts";

export function TransactionDetailScreen() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const [hydrated, setHydrated] = useState(() => useTransactions.persist.hasHydrated());
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const localItem = useTransactions((state) => state.transactions.find((transaction) => transaction.id === id));
  const apiItem = useTransactionStore((state) =>
    state.transactionDetails?.id === id
      ? state.transactionDetails
      : state.transactions.find((transaction) => transaction.id === id),
  );
  const isLoadingDetails = useTransactionStore((state) => state.isLoadingDetails);
  const detailsError = useTransactionStore((state) => state.detailsError);
  const isUpdating = useTransactionStore((state) => state.isUpdating);
  const isDeleting = useTransactionStore((state) => state.isDeleting);
  const backendCategories = useTransactionStore((state) => state.categories);
  const fetchTransactionDetails = useTransactionStore((state) => state.fetchTransactionDetails);
  const syncReferenceData = useTransactionStore((state) => state.syncReferenceData);
  const updateApiTransaction = useTransactionStore((state) => state.updateTransaction);
  const deleteApiTransaction = useTransactionStore((state) => state.deleteTransaction);
  const addCategoryToCache = useTransactionStore((state) => state.addCategoryToCache);

  const hideBalance = useTransactions((state) => state.preferences.hideBalance);
  const removeLocal = useTransactions((state) => state.remove);
  const updateLocalTransaction = useTransactions((state) => state.updateTransaction);
  const { showMessage, showConfirm } = useFeedback();

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    let active = true;
    const unsubscribe = useTransactions.persist.onFinishHydration(() => setHydrated(true));
    void Promise.resolve().then(() => { if (active && useTransactions.persist.hasHydrated()) setHydrated(true); });
    return () => { active = false; unsubscribe(); };
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!id) return;
      let active = true;
      void (async () => {
        const session = await getAuthSession();
        if (!active) return;
        const authed = session.status === "authenticated";
        setIsAuthenticated(authed);
        if (authed) {
          await Promise.all([
            syncReferenceData().catch(() => undefined),
            fetchTransactionDetails(id),
            useAttachmentStore
              .getState()
              .fetchAttachments({ transactionId: id })
              .catch(() => []),
          ]);
        }
      })();
      return () => {
        active = false;
      };
    }, [fetchTransactionDetails, id, syncReferenceData]),
  );

  const item = isAuthenticated ? apiItem : localItem;

  if (!hydrated || (isAuthenticated && isLoadingDetails && !item)) {
    return <Screen><Title title="Transaction Details" back fallback="/screens/activity" /><TransactionDetailSkeleton /></Screen>;
  }
  if (!item) {
    return (
      <Screen>
        <Title title="Transaction Details" back fallback="/screens/activity" />
        <EmptyState
          title="Transaction not found"
          detail={detailsError || "This transaction may have been removed."}
          action={
            isAuthenticated && id ? (
              <Action title="Retry" secondary onPress={() => void fetchTransactionDetails(id)} />
            ) : undefined
          }
        />
      </Screen>
    );
  }

  const type = transactionType(item);
  const isSystemLedger = isSystemLedgerTransaction(item);
  const prefix = isSystemLedger
    ? ""
    : type === "income"
      ? "+"
      : type === "expense"
        ? "−"
        : "↔ ";
  const amountColor = isSystemLedger ? colors.info : transactionAmountColor(type);
  const typeLabel = isSystemLedger && item.ledgerType
    ? getLedgerTransactionLabel(item.ledgerType)
    : type === "income"
      ? "Credit · Income"
      : type === "expense"
        ? "Debit · Expense"
        : "Transfer";
  const TypeIcon = isSystemLedger
    ? FileText
    : type === "income"
      ? ArrowDownLeft
      : type === "expense"
        ? ArrowUpRight
        : ArrowLeftRight;
  const tint = isSystemLedger
    ? colors.cardElevated
    : type === "income"
      ? colors.primarySoft
      : type === "expense"
        ? colors.expenseCard
        : colors.cardElevated;
  const { day, time } = formatDateParts(item.date);
  const amountText = formatFinancialAmount(Math.abs(item.amount), hideBalance, formatCurrency);
  const goalAllocation = item.note?.startsWith("Goal allocation") ?? false;
  const editable = !isSystemLedger;

  const openEditor = () => {
    if (!editable) return;
    setName(item.name); setAmount(String(Math.abs(item.amount))); setCategory(item.category); setNote(item.note ?? ""); setEditing(true);
  };
  const saveChanges = async () => {
    if (isUpdating || !editable) return;
    const value = Number(amount);
    if (!name.trim() || !Number.isFinite(value) || value <= 0) {
      showMessage({ title: "Check transaction details", message: "Enter a name and an amount greater than zero.", variant: "warning" });
      return;
    }

    if (isAuthenticated) {
      try {
        const targetCategoryName = category.trim() || item.category;
        const resolved = await resolveOrCreateCategoryId(targetCategoryName, type, backendCategories);
        if (resolved.created) addCategoryToCache(resolved.created);

        await updateApiTransaction(item.id, {
          name: name.trim(),
          amount: value,
          categoryId: resolved.categoryId,
          note: note.trim() || null,
        });
        setEditing(false);
        showMessage({ title: "Transaction updated", message: "The saved activity and affected account balance were updated.", variant: "success" });
      } catch (err) {
        showMessage({
          title: "Couldn’t save changes",
          message: err instanceof Error ? err.message : "The transaction was not changed.",
          variant: "error",
        });
      }
      return;
    }

    const saved = updateLocalTransaction(item.id, { ...item, name: name.trim(), category: category.trim() || item.category, amount: type === "expense" ? -value : value, note: note.trim() || undefined });
    if (saved) { setEditing(false); showMessage({ title: "Transaction updated", message: "The saved activity and affected account balance were updated.", variant: "success" }); }
    else showMessage({ title: "Couldn’t save changes", message: "The transaction was not changed.", variant: "error" });
  };
  const confirmDelete = () => showConfirm({
    title: "Delete transaction?", message: "This transaction will be removed.", confirmText: "Delete", destructive: true, variant: "error",
    onConfirm: async () => {
      if (isDeleting) return;
      if (isAuthenticated) {
        try {
          await deleteApiTransaction(item.id);
          safeBack("/screens/activity");
        } catch (err) {
          showMessage({
            title: "Couldn’t delete transaction",
            message: err instanceof Error ? err.message : "Please try again.",
            variant: "error",
          });
        }
        return;
      }
      removeLocal(item.id);
      safeBack("/screens/activity");
    },
  });
  const shareId = () => {
    Share.share({ message: String(item.id) }).catch(() => showMessage({ title: "Couldn’t share", message: "Please try again.", variant: "error" }));
  };

  return (
    <Screen>
      <Title title="Transaction Details" back fallback="/screens/activity" />
      <Card gradient={gradients.balanceCard} style={styles.hero}>
        <View style={[styles.heroIcon, { backgroundColor: tint }]}><CategoryIcon category={item.category} size={30} color={amountColor} /></View>
        <Text numberOfLines={2} style={styles.heroName}>{item.name}</Text>
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={[styles.heroAmount, { color: amountColor }]}>{prefix}{amountText}</Text>
        <View style={[styles.badge, { backgroundColor: tint }]}><TypeIcon size={14} color={amountColor} /><Text style={[styles.badgeText, { color: amountColor }]}>{typeLabel}</Text></View>
        <View style={styles.heroDateRow}>
          <CalendarDays size={14} color={colors.textMuted} /><Text style={styles.heroMeta}>{day}</Text>
          <Clock3 size={14} color={colors.textMuted} /><Text style={styles.heroMeta}>{time}</Text>
        </View>
      </Card>
      <Text style={shared.sectionHeading}>Details</Text>
      <Card style={styles.details}>
        <DetailRow icon={<Tag size={18} color={colors.primary} />} label="Category" value={item.category} />
        {item.account ? <DetailRow icon={<Wallet size={18} color={colors.primary} />} label="Account" value={item.account} /> : null}
        {item.toAccount ? <DetailRow icon={<ArrowRight size={18} color={colors.primary} />} label="Transfer to" value={item.toAccount} /> : null}
        {item.paymentMethod ? <DetailRow icon={<CreditCard size={18} color={colors.primary} />} label="Payment method" value={item.paymentMethod} /> : null}
        {item.receiptUri ? <DetailRow icon={<Paperclip size={18} color={colors.primary} />} label="Receipt" value="Attached" /> : null}
        {item.note ? <DetailRow icon={<FileText size={18} color={colors.primary} />} label="Note" value={item.note} /> : null}
        <Pressable accessibilityRole="button" accessibilityLabel="Share full reference ID" onPress={shareId} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
          <View style={styles.rowIcon}><Hash size={18} color={colors.primary} /></View>
          <View style={styles.rowBody}>
            <Text style={shared.caption}>Reference ID</Text>
            <Text numberOfLines={1} style={styles.idValue}>{shortId(String(item.id))}</Text>
          </View>
          <Share2 size={16} color={colors.textMuted} />
        </Pressable>
      </Card>
      <TransactionReceiptsSection
        transactionId={String(item.id)}
        isAuthenticated={isAuthenticated}
      />
      <View style={styles.actions}>
        {item.relatedEntityType === "bill" && (item.billId || item.relatedEntityId) ? (
          <Action
            title="View bill details"
            secondary
            onPress={() =>
              router.push(
                `/screens/bills?billId=${encodeURIComponent(String(item.billId ?? item.relatedEntityId))}&tab=Paid` as never,
              )
            }
          />
        ) : null}
        {editable ? <Action title="Edit transaction" secondary icon={<Pencil size={18} color={colors.primary} />} onPress={openEditor} /> : null}
        {editable ? <Action title="Delete transaction" destructive icon={<Trash2 size={18} color={colors.expense} />} onPress={confirmDelete} /> : null}
      </View>
      {isSystemLedger ? (
        <Text accessibilityRole="text" style={styles.readOnlyNote}>
          {goalAllocation
            ? "Goal allocation history is managed from Savings Goals and cannot be removed here."
            : "This is a system-generated ledger entry and cannot be edited or deleted."}
        </Text>
      ) : null}
      <Sheet visible={editing} title="Edit transaction" onClose={() => setEditing(false)}>
        <FormInput label="Name" value={name} onChangeText={setName} />
        <FormInput label="Amount (₹)" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" secureTextEntry={hideBalance} />
        <FormInput label="Category" value={category} onChangeText={setCategory} />
        <FormInput label="Note" value={note} onChangeText={setNote} />
        <Action title={isUpdating ? "Saving..." : "Save changes"} onPress={() => void saveChanges()} />
        <Action title="Cancel" secondary onPress={() => setEditing(false)} />
      </Sheet>
    </Screen>
  );
}
