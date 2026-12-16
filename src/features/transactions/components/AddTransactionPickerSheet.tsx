import { Pressable } from "react-native";
import { Check } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Sheet } from "../../../components/shared/ModalPrimitives";
import { colors } from "../../../theme";
import { styles } from "../addTransactionParts";
import {
  PAYMENT_METHODS,
  type AddTransactionPicker,
} from "../utils/addTransactionHelpers";

type Props = {
  picker: AddTransactionPicker;
  today: Date;
  transactionDate: Date;
  accounts: string[];
  account: string;
  toAccount: string;
  paymentMethod: string;
  onSelectDate: (date: Date) => void;
  onSelectAccount: (value: string) => void;
  onSelectDestination: (value: string) => void;
  onSelectPayment: (value: string) => void;
  onClose: () => void;
};

export function AddTransactionPickerSheet({
  picker,
  today,
  transactionDate,
  accounts,
  account,
  toAccount,
  paymentMethod,
  onSelectDate,
  onSelectAccount,
  onSelectDestination,
  onSelectPayment,
  onClose,
}: Props) {
  const pickerOptions =
    picker === "date"
      ? [
          {
            label: `Today · ${today.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`,
            value: today,
          },
          {
            label: `Yesterday · ${new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`,
            value: new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1),
          },
        ]
      : picker === "account" || picker === "destination"
        ? accounts
            .filter((value) => picker !== "destination" || value !== account)
            .map((value) => ({ label: value, value }))
        : PAYMENT_METHODS.map((value) => ({ label: value, value }));

  const title =
    picker === "date"
      ? "Select date"
      : picker === "payment"
        ? "Payment method"
        : picker === "destination"
          ? "To account"
          : "Select account";

  return (
    <Sheet visible={picker !== null} title={title} onClose={onClose}>
      {pickerOptions.map((option) => {
        const selected =
          picker === "date"
            ? new Date(option.value as Date).toDateString() === transactionDate.toDateString()
            : (picker === "account"
                ? account
                : picker === "destination"
                  ? toAccount
                  : paymentMethod) === option.value;
        return (
          <Pressable
            key={option.label}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => {
              if (picker === "date") onSelectDate(option.value as Date);
              else if (picker === "account") onSelectAccount(option.value as string);
              else if (picker === "destination") onSelectDestination(option.value as string);
              else onSelectPayment(option.value as string);
              onClose();
            }}
            style={styles.option}
          >
            <Text style={styles.optionText}>{option.label}</Text>
            {selected ? <Check size={18} color={colors.primary} /> : null}
          </Pressable>
        );
      })}
    </Sheet>
  );
}
