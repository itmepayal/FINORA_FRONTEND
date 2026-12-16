import { CalendarDays, CreditCard, Wallet } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Card } from "../../../components/ui";
import type { TransactionType } from "../../../store/transactions";
import { colors } from "../../../theme";
import { OptionRow, styles } from "../addTransactionParts";
import type { AddTransactionPicker } from "../utils/addTransactionHelpers";

type Props = {
  type: TransactionType;
  account: string;
  toAccount: string;
  paymentMethod: string;
  dateLabel: string;
  onOpenPicker: (picker: Exclude<AddTransactionPicker, null>) => void;
};

export function AddTransactionOptionsCard({
  type,
  account,
  toAccount,
  paymentMethod,
  dateLabel,
  onOpenPicker,
}: Props) {
  return (
    <Card style={styles.optionsCard}>
      <OptionRow
        icon={<Wallet size={18} color={colors.primary} />}
        label={type === "transfer" ? "From account" : "Account"}
        value={account}
        onPress={() => onOpenPicker("account")}
      />
      {type === "transfer" ? (
        <>
          <OptionRow
            icon={<Wallet size={18} color={colors.info} />}
            label="To account"
            value={toAccount}
            onPress={() => onOpenPicker("destination")}
          />
          <Text style={styles.muted}>
            Local bookkeeping only. This updates the two saved balances and does not move money through a bank.
          </Text>
        </>
      ) : null}
      {type !== "transfer" ? (
        <OptionRow
          icon={<CreditCard size={18} color={colors.primary} />}
          label="Payment method"
          value={paymentMethod}
          onPress={() => onOpenPicker("payment")}
        />
      ) : null}
      <OptionRow
        icon={<CalendarDays size={18} color={colors.primary} />}
        label="Date"
        value={dateLabel}
        onPress={() => onOpenPicker("date")}
      />
    </Card>
  );
}
