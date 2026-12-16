import { View } from "react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Action, Chip, FormInput } from "../../../components/ui";
import { Sheet } from "../../../components/shared/FeatureScreenShared";
import type { BackendAccount } from "../../../services/accounts/accounts.types";
import type { LiabilityKind } from "../../../services/wealth/wealth.types";
import { colors, spacing } from "../../../theme";

export function WealthEditorSheet({
  editor,
  editingId,
  name,
  type,
  liabilityKind,
  value,
  emi,
  lender = "",
  interestRatePct = "",
  termMonths = "",
  minDue = "",
  disburseToAccountId = "",
  quantity = "",
  costBasis = "",
  fundingAccountId = "",
  accounts = [],
  hideBalance,
  saving = false,
  errorText,
  onChangeName,
  onChangeType,
  onChangeLiabilityKind,
  onChangeValue,
  onChangeEmi,
  onChangeLender,
  onChangeInterestRatePct,
  onChangeTermMonths,
  onChangeMinDue,
  onSelectDisburseAccount,
  onChangeQuantity,
  onChangeCostBasis,
  onSelectFundingAccount,
  onSave,
  onClose,
}: {
  editor: "investment" | "asset" | "liability" | null;
  editingId: string | null;
  name: string;
  type: string;
  liabilityKind: LiabilityKind;
  value: string;
  emi: string;
  lender?: string;
  interestRatePct?: string;
  termMonths?: string;
  minDue?: string;
  disburseToAccountId?: string;
  quantity?: string;
  costBasis?: string;
  fundingAccountId?: string;
  accounts?: BackendAccount[];
  hideBalance: boolean;
  saving?: boolean;
  errorText?: string | null;
  onChangeName: (v: string) => void;
  onChangeType: (v: string) => void;
  onChangeLiabilityKind: (v: LiabilityKind) => void;
  onChangeValue: (v: string) => void;
  onChangeEmi: (v: string) => void;
  onChangeLender?: (v: string) => void;
  onChangeInterestRatePct?: (v: string) => void;
  onChangeTermMonths?: (v: string) => void;
  onChangeMinDue?: (v: string) => void;
  onSelectDisburseAccount?: (id: string) => void;
  onChangeQuantity?: (v: string) => void;
  onChangeCostBasis?: (v: string) => void;
  onSelectFundingAccount?: (id: string) => void;
  onSave: () => void;
  onClose: () => void;
}) {
  const titleLabel =
    editor === "investment"
      ? "investment"
      : editor === "asset"
        ? "asset"
        : "liability";

  const typePlaceholder =
    editor === "investment"
      ? "Mutual fund, Stocks, FD, Gold"
      : editor === "asset"
        ? "Real Estate, Vehicle, Gold"
        : liabilityKind === "credit_card"
          ? "Credit Card"
          : "Home Loan, Car Loan";

  return (
    <Sheet
      visible={!!editor}
      title={`${editingId ? "Edit" : "Add"} ${titleLabel}`}
      onClose={onClose}
    >
      {editor === "liability" ? (
        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          <Chip
            text="Credit Card"
            active={liabilityKind === "credit_card"}
            onPress={() => onChangeLiabilityKind("credit_card")}
          />
          <Chip
            text="Loan"
            active={liabilityKind === "loan"}
            onPress={() => onChangeLiabilityKind("loan")}
          />
        </View>
      ) : null}
      <FormInput
        label="Name"
        value={name}
        onChangeText={onChangeName}
        placeholder={
          editor === "investment"
            ? "Nifty 50 Index Fund"
            : editor === "asset"
              ? "Gold Coins"
              : "HDFC Millennia Card"
        }
      />
      <FormInput
        label="Type"
        value={type}
        onChangeText={onChangeType}
        placeholder={typePlaceholder}
      />
      <FormInput
        label={
          editor === "liability" ? "Outstanding balance (₹)" : "Current value (₹)"
        }
        value={value}
        onChangeText={onChangeValue}
        keyboardType="decimal-pad"
        secureTextEntry={hideBalance}
        placeholder="10000"
      />
      {editor === "liability" ? (
        <>
          <FormInput
            label="Monthly EMI (₹, optional)"
            value={emi}
            onChangeText={onChangeEmi}
            keyboardType="decimal-pad"
            secureTextEntry={hideBalance}
            placeholder="8500"
          />
          {onChangeMinDue ? (
            <FormInput
              label="Minimum due (₹, optional)"
              value={minDue}
              onChangeText={onChangeMinDue}
              keyboardType="decimal-pad"
              placeholder="1250"
            />
          ) : null}
          {!editingId && onChangeLender ? (
            <FormInput
              label="Lender / Bank (optional)"
              value={lender}
              onChangeText={onChangeLender}
              placeholder="HDFC Bank"
            />
          ) : null}
          {!editingId && onChangeInterestRatePct ? (
            <FormInput
              label="Interest rate % p.a. (optional)"
              value={interestRatePct}
              onChangeText={onChangeInterestRatePct}
              keyboardType="decimal-pad"
              placeholder="9.5"
            />
          ) : null}
          {!editingId && liabilityKind === "loan" && onChangeTermMonths ? (
            <FormInput
              label="Tenure in months (optional)"
              value={termMonths}
              onChangeText={onChangeTermMonths}
              keyboardType="numeric"
              placeholder="24"
            />
          ) : null}
          {!editingId &&
          liabilityKind === "loan" &&
          onSelectDisburseAccount &&
          accounts.length > 0 ? (
            <View style={{ gap: spacing.xs }}>
              <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                Disburse loan proceeds to account (optional)
              </Text>
              <View
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  gap: spacing.xs,
                }}
              >
                <Chip
                  text="Track only"
                  active={disburseToAccountId === ""}
                  onPress={() => onSelectDisburseAccount("")}
                />
                {accounts.map((acc) => (
                  <Chip
                    key={acc._id}
                    text={acc.name}
                    active={disburseToAccountId === acc._id}
                    onPress={() => onSelectDisburseAccount(acc._id)}
                  />
                ))}
              </View>
            </View>
          ) : null}
        </>
      ) : null}
      {editor !== "liability" && !editingId ? (
        <>
          {editor === "investment" && onChangeQuantity ? (
            <FormInput
              label="Units / Quantity (optional)"
              value={quantity}
              onChangeText={onChangeQuantity}
              keyboardType="decimal-pad"
              placeholder="10"
            />
          ) : null}
          {onChangeCostBasis ? (
            <FormInput
              label="Purchase cost / Cost basis (₹, optional)"
              value={costBasis}
              onChangeText={onChangeCostBasis}
              keyboardType="decimal-pad"
              placeholder="10000"
            />
          ) : null}
          {onSelectFundingAccount && accounts.length > 0 ? (
            <View style={{ gap: spacing.xs }}>
              <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                Debit purchase from account (optional)
              </Text>
              <View
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  gap: spacing.xs,
                }}
              >
                <Chip
                  text="Track only"
                  active={fundingAccountId === ""}
                  onPress={() => onSelectFundingAccount("")}
                />
                {accounts.map((acc) => (
                  <Chip
                    key={acc._id}
                    text={acc.name}
                    active={fundingAccountId === acc._id}
                    onPress={() => onSelectFundingAccount(acc._id)}
                  />
                ))}
              </View>
            </View>
          ) : null}
        </>
      ) : null}
      {errorText ? (
        <Text style={{ color: colors.expense, fontSize: 13 }}>{errorText}</Text>
      ) : null}
      <Action
        title={saving ? "Saving..." : editingId ? "Save changes" : "Save"}
        disabled={saving}
        onPress={onSave}
      />
    </Sheet>
  );
}
