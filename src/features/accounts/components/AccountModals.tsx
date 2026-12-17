import { useEffect, useState } from "react";
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from "react-native";
import { ArrowUpDown, ShieldCheck } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Action, Card, Chip, FormInput } from "../../../components/ui/index";
import {
  AccountPicker,
  Sheet,
  dateLabel,
  styles,
  todayIso,
} from "../../../components/shared/FeatureScreenShared";
import {
  fromPaise,
  toPaise,
  type FinanceAccount,
  type Liability,
  type Transaction,
} from "../../../store/transactions";
import { getTransactionsApi } from "../../../services/transaction/transaction.api";
import { mapBackendTransactionToUi } from "../../../services/transaction/transaction.service";
import { useVerificationStore } from "../../../store/verification/verification.store";
import { colors, radius, sizes, spacing, typography } from "../../../theme";
import { transactionAmountColor } from "../../../utils/transaction-presentation";

type EditorSheetProps = {
  visible: boolean;
  editing: FinanceAccount | null;
  name: string;
  kind: FinanceAccount["kind"];
  balance: string;
  primary: boolean;
  hideBalance: boolean;
  saving?: boolean;
  onChangeName: (value: string) => void;
  onChangeKind: (value: FinanceAccount["kind"]) => void;
  onChangeBalance: (value: string) => void;
  onTogglePrimary: () => void;
  onSave: () => void;
  onClose: () => void;
};

export function AccountEditorSheet({
  visible,
  editing,
  name,
  kind,
  balance,
  primary,
  hideBalance,
  saving = false,
  onChangeName,
  onChangeKind,
  onChangeBalance,
  onTogglePrimary,
  onSave,
  onClose,
}: EditorSheetProps) {
  return (
    <Sheet
      visible={visible}
      title={editing ? "Edit account" : "Add account"}
      onClose={onClose}
    >
      <FormInput
        label="Account name"
        value={name}
        onChangeText={onChangeName}
        placeholder="Bank account"
      />
      <Text style={styles.fieldLabel}>Account type</Text>
      <View style={styles.pickerList}>
        {(
          [
            { value: "savings", label: "Savings" },
            { value: "wallet", label: "Wallet" },
            { value: "cash", label: "Cash" },
          ] as const
        ).map((item) => (
          <Chip
            key={item.value}
            text={item.label}
            active={kind === item.value}
            onPress={() => onChangeKind(item.value)}
          />
        ))}
      </View>
      {!editing ? (
        <FormInput
          label="Opening Balance (INR)"
          description="Enter the amount currently available in this account."
          value={balance}
          onChangeText={onChangeBalance}
          keyboardType="decimal-pad"
          secureTextEntry={hideBalance}
          placeholder="0"
          editable={!saving}
        />
      ) : null}
      <Chip
        text={primary ? "✓ Primary account" : "Set as primary"}
        active={primary}
        onPress={onTogglePrimary}
      />
      <Action
        title={
          saving
            ? editing
              ? "Saving..."
              : "Creating account..."
            : editing
              ? "Save changes"
              : "Add account"
        }
        loading={saving}
        disabled={saving}
        onPress={onSave}
      />
    </Sheet>
  );
}

type TransferSheetProps = {
  visible: boolean;
  accounts: FinanceAccount[];
  liabilities?: Liability[];
  fromId: string;
  toId: string;
  transferAmount: string;
  transferDate: string;
  note: string;
  hideBalance: boolean;
  totalBalance: number;
  submitting?: boolean;
  isOffline?: boolean;
  onSelectFrom: (value: string) => void;
  onSelectTo: (value: string) => void;
  onSwapAccounts?: () => void;
  onChangeAmount: (value: string) => void;
  onChangeDate: (value: string) => void;
  onChangeNote: (value: string) => void;
  onSave: () => void;
  onClose: () => void;
};

function formatInr(amount: number, hideBalance: boolean): string {
  if (hideBalance) return "••••";
  return `₹${Math.abs(amount).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

export function AccountTransferSheet({
  visible,
  accounts,
  liabilities = [],
  fromId,
  toId,
  transferAmount,
  transferDate,
  note,
  hideBalance,
  totalBalance,
  submitting = false,
  isOffline = false,
  onSelectFrom,
  onSelectTo,
  onSwapAccounts,
  onChangeAmount,
  onChangeDate,
  onChangeNote,
  onSave,
  onClose,
}: TransferSheetProps) {
  const fromAcc = accounts.find((a) => a.id === fromId);
  const toAsset = accounts.find((a) => a.id === toId);
  const toLiability = liabilities.find((l) => l.id === toId);
  const numericAmount = Number(transferAmount);
  const hasValidFormat = /^\d+(\.\d{1,2})?$/.test(transferAmount.trim());
  const isFutureDate =
    /^\d{4}-\d{2}-\d{2}$/.test(transferDate) && transferDate > todayIso();

  let validationMessage: string | null = null;
  if (fromId && toId && fromId === toId) {
    validationMessage = "From aur To account alag hone chahiye.";
  } else if (
    transferAmount.trim() &&
    (!hasValidFormat || !Number.isFinite(numericAmount) || numericAmount <= 0)
  ) {
    validationMessage = "0 se zyada valid amount daalein (max 2 decimals).";
  } else if (
    fromAcc &&
    Number.isFinite(numericAmount) &&
    numericAmount > fromAcc.balance
  ) {
    validationMessage = `Balance se zyada hai, max ${formatInr(fromAcc.balance, false)}`;
  } else if (
    toLiability &&
    Number.isFinite(numericAmount) &&
    numericAmount > toLiability.balance
  ) {
    validationMessage = `Outstanding se zyada hai, max ${formatInr(toLiability.balance, false)}`;
  } else if (isFutureDate) {
    validationMessage = "Future date select nahi kar sakte.";
  }

  const canSubmit =
    !submitting &&
    !isOffline &&
    !validationMessage &&
    Boolean(fromAcc) &&
    Boolean(toAsset || toLiability) &&
    hasValidFormat &&
    numericAmount > 0;

  const destinationOptions: FinanceAccount[] = [
    ...accounts.filter((account) => account.id !== fromId),
    ...liabilities.map((l) => ({
      id: l.id,
      name: `${l.name} (Pay bill)`,
      kind: "wallet" as const,
      balance: l.balance,
      primary: false,
      icon: "credit-card",
    })),
  ];

  const showPreview = Boolean(
    fromAcc &&
    (toAsset || toLiability) &&
    hasValidFormat &&
    numericAmount > 0 &&
    !validationMessage,
  );

  return (
    <Sheet
      visible={visible}
      title="Transfer between accounts"
      onClose={onClose}
    >
      {isOffline ? (
        <Text style={s.warningText}>
          Offline mode — internet connect hone par transfer karein.
        </Text>
      ) : null}

      <View style={styles.rowBetween}>
        <Text style={styles.fieldLabel}>From account</Text>
        {onSwapAccounts && toAsset ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Swap accounts"
            onPress={onSwapAccounts}
            style={({ pressed }) => [s.swapButton, pressed && s.pressed]}
          >
            <ArrowUpDown size={18} color={colors.primary} />
          </Pressable>
        ) : null}
      </View>
      <AccountPicker
        accounts={accounts}
        selectedId={fromId}
        onSelect={onSelectFrom}
      />

      <Text style={styles.fieldLabel}>To account</Text>
      <AccountPicker
        accounts={destinationOptions}
        selectedId={toId}
        onSelect={onSelectTo}
      />

      <FormInput
        label="Amount (₹)"
        value={transferAmount}
        onChangeText={(v) => {
          const cleaned = v.replace(/,/g, "");
          if (/^\d{0,9}(?:\.\d{0,2})?$/.test(cleaned)) onChangeAmount(cleaned);
        }}
        keyboardType="decimal-pad"
        secureTextEntry={hideBalance}
        placeholder="5000"
      />

      {fromAcc ? (
        <View style={styles.pickerList}>
          {[
            { label: "Full balance", value: fromAcc.balance },
            { label: "₹500", value: 500 },
            { label: "₹1,000", value: 1000 },
          ]
            .filter((chip) => chip.value > 0 && chip.value <= fromAcc.balance)
            .map((chip) => (
              <Chip
                key={chip.label}
                text={chip.label}
                active={numericAmount === chip.value}
                onPress={() => onChangeAmount(String(chip.value))}
              />
            ))}
        </View>
      ) : null}

      {validationMessage ? (
        <Text style={s.errorText}>{validationMessage}</Text>
      ) : null}

      {showPreview && fromAcc ? (
        <Card style={s.previewCard}>
          <Text style={styles.caption}>
            {fromAcc.name} {formatInr(fromAcc.balance, hideBalance)} →{" "}
            {formatInr(fromAcc.balance - numericAmount, hideBalance)}
          </Text>
          {toAsset ? (
            <>
              <Text style={styles.caption}>
                {toAsset.name} {formatInr(toAsset.balance, hideBalance)} →{" "}
                {formatInr(toAsset.balance + numericAmount, hideBalance)}
              </Text>
              <Text style={s.previewTotal}>
                Total balance same: {formatInr(totalBalance, hideBalance)}
              </Text>
            </>
          ) : toLiability ? (
            <>
              <Text style={styles.caption}>
                {toLiability.name} outstanding{" "}
                {formatInr(toLiability.balance, hideBalance)} →{" "}
                {formatInr(toLiability.balance - numericAmount, hideBalance)}
              </Text>
              <Text style={s.previewTotal}>
                Total balance {formatInr(totalBalance, hideBalance)} →{" "}
                {formatInr(totalBalance - numericAmount, hideBalance)}
              </Text>
            </>
          ) : null}
        </Card>
      ) : null}

      <FormInput
        label="Date (YYYY-MM-DD)"
        value={transferDate}
        onChangeText={onChangeDate}
        placeholder={todayIso()}
      />
      <FormInput
        label="Note (optional)"
        value={note}
        onChangeText={onChangeNote}
        placeholder="Monthly savings"
      />

      {submitting ? (
        <ActivityIndicator size="small" color={colors.primary} />
      ) : (
        <Action
          title={isOffline ? "Offline" : "Transfer karo"}
          onPress={() => {
            if (canSubmit) onSave();
          }}
        />
      )}
    </Sheet>
  );
}

type DetailsSheetProps = {
  details: FinanceAccount | null;
  openingBalance?: number;
  transactions: Transaction[];
  isAuthenticated?: boolean;
  money: (amount: number) => string;
  onEdit?: () => void;
  onAdjustBalance?: () => void;
  onDelete?: () => void;
  onClose: () => void;
};

export function AccountDetailsSheet({
  details,
  openingBalance,
  transactions,
  isAuthenticated = false,
  money,
  onEdit,
  onAdjustBalance,
  onDelete,
  onClose,
}: DetailsSheetProps) {
  const [remoteItems, setRemoteItems] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  useEffect(() => {
    let active = true;
    if (!details || !isAuthenticated) {
      return () => {
        active = false;
      };
    }
    void Promise.resolve().then(() => {
      if (!active) return;
      setRemoteItems([]);
      setHasMore(false);
      setPage(1);
      setLoading(true);
    });
    void getTransactionsApi({
      accountId: details.id,
      page: 1,
      limit: 15,
      sortOrder: "desc",
    })
      .then((res) => {
        if (!active) return;
        setRemoteItems(
          res.items.map((item) => mapBackendTransactionToUi(item)),
        );
        setPage(1);
        setHasMore(res.pagination.hasNextPage);
      })
      .catch(() => {
        if (active) setRemoteItems([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [details, isAuthenticated]);

  const loadMore = async () => {
    if (!details || !isAuthenticated || loading || !hasMore) return;
    setLoading(true);
    try {
      const nextPage = page + 1;
      const res = await getTransactionsApi({
        accountId: details.id,
        page: nextPage,
        limit: 15,
        sortOrder: "desc",
      });
      setRemoteItems((prev) => [
        ...prev,
        ...res.items.map((item) => mapBackendTransactionToUi(item)),
      ]);
      setPage(nextPage);
      setHasMore(res.pagination.hasNextPage);
    } finally {
      setLoading(false);
    }
  };

  const localMatching = details
    ? transactions.filter((item) => {
        const tx = item as Transaction & {
          accountId?: string | null;
          toAccountId?: string | null;
        };
        if (tx.accountId || tx.toAccountId) {
          return tx.accountId === details.id || tx.toAccountId === details.id;
        }
        return item.account === details.name || item.toAccount === details.name;
      })
    : [];

  const matching = isAuthenticated ? remoteItems : localMatching;

  return (
    <Sheet
      visible={!!details}
      title={details?.name ?? "Account details"}
      onClose={onClose}
    >
      {details ? (
        <>
          <Text style={styles.summaryAmount}>{money(details.balance)}</Text>
          <Text style={styles.caption}>
            Current balance
            {openingBalance !== undefined
              ? ` · Opening balance: ${money(openingBalance)}`
              : ""}
          </Text>
          {onAdjustBalance || onEdit || onDelete ? (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.xs }}>
              {onAdjustBalance ? (
                <Action
                  title="Adjust / Reconcile balance"
                  secondary
                  onPress={onAdjustBalance}
                />
              ) : null}
              {onEdit ? (
                <Action title="Edit" secondary onPress={onEdit} />
              ) : null}
              {onDelete ? (
                <Action title="Delete" destructive onPress={onDelete} />
              ) : null}
            </View>
          ) : null}
          {loading && matching.length === 0 ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : null}
          {matching.map((item) => (
            <View key={item.id} style={[styles.rowBetween, s.detailRow]}>
              <View style={s.detailMeta}>
                <Text style={styles.cardTitle} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.caption}>{dateLabel(item.date)}</Text>
              </View>
              <Text
                style={[
                  s.detailAmount,
                  { color: transactionAmountColor(item.type) },
                ]}
              >
                {item.type === "expense"
                  ? "−"
                  : item.type === "transfer"
                    ? "↔ "
                    : "+"}
                {money(item.amount)}
              </Text>
            </View>
          ))}
          {!loading && matching.length === 0 ? (
            <Text style={styles.muted}>
              No transactions for this account yet.
            </Text>
          ) : null}
          {isAuthenticated && hasMore ? (
            <Action
              title={loading ? "Loading..." : "Load more"}
              secondary
              onPress={() => void loadMore()}
            />
          ) : null}
        </>
      ) : null}
    </Sheet>
  );
}

export function AccountVerificationSheet({
  account,
  onVerified,
  onClose,
}: {
  account: FinanceAccount | null;
  onVerified: () => void;
  onClose: () => void;
}) {
  const {
    verificationId,
    upiLink,
    status,
    last4,
    ifsc,
    holderNameFromBank,
    isInitiating,
    isPolling,
    error,
    initiateRpd,
    pollStatus,
    reset,
  } = useVerificationStore();

  useEffect(() => {
    if (!account) {
      reset();
      return;
    }
    void initiateRpd(account.id);
    return () => {
      reset();
    };
  }, [account, initiateRpd, reset]);

  useEffect(() => {
    if (!verificationId) return;
    if (status === "SUCCESS" || status === "EXPIRED" || status === "FAILURE") {
      if (status === "SUCCESS") onVerified();
      return;
    }
    const timer = setInterval(() => {
      void pollStatus(verificationId);
    }, 4000);
    return () => clearInterval(timer);
  }, [onVerified, pollStatus, status, verificationId]);

  const isTerminal =
    status === "SUCCESS" || status === "EXPIRED" || status === "FAILURE";

  return (
    <Sheet
      visible={!!account}
      title={account ? `Verify · ${account.name}` : "Verify bank account"}
      onClose={onClose}
    >
      {account ? (
        <>
          <Text style={styles.caption}>
            Verify ownership via Cashfree Reverse Penny Drop (₹1 UPI). Bank login or passwords are never requested.
          </Text>

          {isInitiating ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : null}

          {error ? <Text style={s.errorText}>{error}</Text> : null}

          {status ? (
            <Card style={s.previewCard}>
              <View style={styles.rowStart}>
                <ShieldCheck
                  size={18}
                  color={
                    status === "SUCCESS"
                      ? colors.primary
                      : status === "FAILURE" || status === "EXPIRED"
                        ? colors.expense
                        : colors.warning
                  }
                />
                <Text style={styles.cardTitle}>Status: {status}</Text>
              </View>
              {holderNameFromBank ? (
                <Text style={styles.caption}>
                  Account holder: {holderNameFromBank}
                </Text>
              ) : null}
              {last4 ? (
                <Text style={styles.caption}>
                  Account ending: ••••{last4}
                  {ifsc ? ` · IFSC ${ifsc}` : ""}
                </Text>
              ) : null}
            </Card>
          ) : null}

          {upiLink && !isTerminal ? (
            <Action
              title="Open UPI App (₹1)"
              onPress={() => void Linking.openURL(upiLink)}
            />
          ) : null}

          {verificationId && !isTerminal ? (
            <Action
              title={isPolling ? "Checking status..." : "Refresh status"}
              secondary
              onPress={() => void pollStatus(verificationId)}
            />
          ) : null}

          {status === "FAILURE" || status === "EXPIRED" || error ? (
            <Action
              title="Retry verification"
              secondary
              onPress={() => void initiateRpd(account.id)}
            />
          ) : null}
        </>
      ) : null}
    </Sheet>
  );
}

export function AccountAdjustBalanceSheet({
  account,
  actualBalance,
  reason = "",
  hideBalance,
  saving = false,
  money,
  onChangeActualBalance,
  onChangeReason,
  onConfirm,
  onClose,
}: {
  account: FinanceAccount | null;
  actualBalance: string;
  reason?: string;
  hideBalance: boolean;
  saving?: boolean;
  money: (amount: number) => string;
  onChangeActualBalance: (value: string) => void;
  onChangeReason?: (value: string) => void;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const currentPaise = toPaise(account?.balance ?? 0);
  const trimmedActual = actualBalance.trim();
  const hasValidFormat = /^-?\d+(\.\d{1,2})?$/.test(trimmedActual);
  const parsedActual = hasValidFormat ? Number(trimmedActual) : NaN;
  const hasValidInput = hasValidFormat && Number.isFinite(parsedActual);
  const targetPaise = hasValidInput ? toPaise(parsedActual) : currentPaise;
  const diffPaise = targetPaise - currentPaise;
  const diffAmount = fromPaise(diffPaise);

  return (
    <Sheet
      visible={!!account}
      title={account ? `Adjust ${account.name}` : "Adjust / Reconcile balance"}
      onClose={onClose}
    >
      {account ? (
        <>
          <Card style={s.previewCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.caption}>Current tracked balance</Text>
              <Text style={styles.cardTitle}>{money(account.balance)}</Text>
            </View>
            {hasValidInput ? (
              <View style={styles.rowBetween}>
                <Text style={styles.caption}>Difference</Text>
                <Text
                  style={[
                    styles.cardTitle,
                    {
                      color:
                        diffPaise > 0
                          ? colors.income
                          : diffPaise < 0
                            ? colors.expense
                            : colors.textMuted,
                    },
                  ]}
                >
                  {diffPaise > 0 ? "+" : diffPaise < 0 ? "−" : ""}
                  {money(Math.abs(diffAmount))}
                </Text>
              </View>
            ) : null}
          </Card>

          <FormInput
            label="Actual balance (INR)"
            value={actualBalance}
            onChangeText={onChangeActualBalance}
            keyboardType="decimal-pad"
            secureTextEntry={hideBalance}
            placeholder={String(account.balance)}
            editable={!saving}
          />

          {onChangeReason ? (
            <FormInput
              label="Reason (optional)"
              value={reason}
              onChangeText={onChangeReason}
              placeholder="e.g., Bank statement reconciliation"
              editable={!saving}
            />
          ) : null}

          <Text style={s.warningText}>
            This will create a balance adjustment entry. It will not modify your
            historical transactions.
          </Text>

          <Action
            title={saving ? "Adjusting..." : "Confirm balance adjustment"}
            loading={saving}
            disabled={saving || !hasValidInput || diffPaise === 0}
            onPress={onConfirm}
          />
        </>
      ) : null}
    </Sheet>
  );
}

const s = StyleSheet.create({
  warningText: { color: colors.warning, ...typography.caption },
  errorText: { color: colors.expense, ...typography.caption },
  swapButton: {
    minWidth: sizes.touchTarget,
    minHeight: sizes.touchTarget,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.cardElevated,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: { opacity: 0.78 },
  previewCard: { gap: spacing.xs },
  previewTotal: { color: colors.primary, ...typography.caption },
  detailRow: { minHeight: sizes.touchTarget },
  detailMeta: { flex: 1, minWidth: 0 },
  detailAmount: { ...typography.numeric },
});
