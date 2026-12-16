import { View } from "react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Action, Chip, FormInput } from "../../../components/ui";
import { Sheet } from "../../../components/shared/FeatureScreenShared";
import type { BackendAccount } from "../../../services/accounts/accounts.types";
import { colors, spacing } from "../../../theme";

export type WealthLifecycleMode = "sell" | "dispose" | "repay" | null;

export function WealthLifecycleSheet({
  mode,
  itemName,
  accounts,
  accountId,
  amount,
  quantity = "",
  availableQuantity,
  interest,
  fee,
  note,
  saving = false,
  errorText,
  onSelectAccount,
  onChangeAmount,
  onChangeQuantity,
  onChangeInterest,
  onChangeFee,
  onChangeNote,
  onSubmit,
  onClose,
}: {
  mode: WealthLifecycleMode;
  itemName: string;
  accounts: BackendAccount[];
  accountId: string;
  amount: string;
  quantity?: string;
  availableQuantity?: number;
  interest: string;
  fee: string;
  note: string;
  saving?: boolean;
  errorText?: string | null;
  onSelectAccount: (id: string) => void;
  onChangeAmount: (v: string) => void;
  onChangeQuantity?: (v: string) => void;
  onChangeInterest: (v: string) => void;
  onChangeFee: (v: string) => void;
  onChangeNote: (v: string) => void;
  onSubmit: () => void;
  onClose: () => void;
}) {
  const title =
    mode === "sell"
      ? `Sell ${itemName}`
      : mode === "dispose"
        ? `Dispose ${itemName}`
        : `Repay ${itemName}`;

  const submitLabel =
    mode === "sell"
      ? "Confirm sale"
      : mode === "dispose"
        ? "Confirm disposal"
        : "Record repayment";

  return (
    <Sheet visible={Boolean(mode)} title={title} onClose={onClose}>
      <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
        {mode === "repay"
          ? "Pay from account"
          : mode === "sell"
            ? "Credit proceeds to account"
            : "Credit proceeds to account (optional)"}
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.xs }}>
        {mode === "dispose" ? (
          <Chip
            text="No cash account"
            active={accountId === ""}
            onPress={() => onSelectAccount("")}
          />
        ) : null}
        {accounts.map((acc) => (
          <Chip
            key={acc._id}
            text={acc.name}
            active={accountId === acc._id}
            onPress={() => onSelectAccount(acc._id)}
          />
        ))}
      </View>

      <Text style={{ color: colors.textMuted, fontSize: 11 }}>
        {mode === "sell"
          ? "Selling updates investment holdings and credits proceeds to your selected account."
          : mode === "dispose"
            ? "Disposal removes this asset from active holdings and optionally credits proceeds."
            : "Repayment debits your selected account and reduces this liability's outstanding balance."}
      </Text>

      <FormInput
        label={mode === "repay" ? "Principal (₹)" : "Proceeds (₹)"}
        value={amount}
        onChangeText={onChangeAmount}
        keyboardType="numeric"
        placeholder={mode === "dispose" ? "0" : "10000"}
      />

      {mode === "sell" && onChangeQuantity ? (
        <FormInput
          label={
            availableQuantity !== undefined && availableQuantity > 0
              ? `Units to sell (Available: ${availableQuantity})`
              : "Units to sell (optional)"
          }
          value={quantity}
          onChangeText={onChangeQuantity}
          keyboardType="decimal-pad"
          placeholder={
            availableQuantity !== undefined && availableQuantity > 0
              ? String(availableQuantity)
              : "10"
          }
        />
      ) : null}

      {mode === "repay" ? (
        <>
          <FormInput
            label="Interest (₹, optional)"
            value={interest}
            onChangeText={onChangeInterest}
            keyboardType="numeric"
            placeholder="0"
          />
          <FormInput
            label="Fee (₹, optional)"
            value={fee}
            onChangeText={onChangeFee}
            keyboardType="numeric"
            placeholder="0"
          />
        </>
      ) : null}

      <FormInput
        label="Note (optional)"
        value={note}
        onChangeText={onChangeNote}
        placeholder="Optional reference note"
      />

      {errorText ? (
        <Text style={{ color: colors.expense, fontSize: 12 }}>{errorText}</Text>
      ) : null}

      <Action
        title={submitLabel}
        onPress={onSubmit}
        loading={saving}
        disabled={saving}
      />
    </Sheet>
  );
}
