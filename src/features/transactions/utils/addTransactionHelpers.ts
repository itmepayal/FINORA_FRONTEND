import type { FinanceAccount, TransactionType } from "../../../store/transactions";

export const ADD_TRANSACTION_CATEGORIES = [
  { name: "Food" },
  { name: "Transport" },
  { name: "Shopping" },
  { name: "Bills" },
  { name: "Health" },
  { name: "Travel" },
  { name: "Study" },
  { name: "Others" },
] as const;

export const ADD_INCOME_CATEGORIES = [
  { name: "Salary" },
  { name: "Freelance" },
  { name: "Bonus" },
  { name: "Business Income" },
  { name: "Investment" },
  { name: "Other Income" },
] as const;

export const PAYMENT_METHODS = ["UPI", "Card", "Cash", "Bank transfer"] as const;

export type AddTransactionPicker = "date" | "account" | "destination" | "payment" | null;

export function formatTransactionDateLabel(transactionDate: Date, today: Date): string {
  if (transactionDate.toDateString() === today.toDateString()) {
    return `Today, ${transactionDate.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`;
  }
  return transactionDate.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

type ValidationError = { title: string; message: string };

export function validateTransactionInput(params: {
  amount: string;
  type: TransactionType;
  account: string;
  toAccount: string;
  accountRecords: FinanceAccount[];
}): ValidationError | null {
  const { amount, type, account, toAccount, accountRecords } = params;
  const numericAmount = Number(amount);

  if (!amount.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0) {
    return { title: "Enter a valid amount", message: "Add an amount greater than zero to continue." };
  }
  if (type === "transfer" && account === toAccount) {
    return { title: "Choose two accounts", message: "A transfer needs a different destination account." };
  }
  if (
    type === "transfer" &&
    numericAmount > (accountRecords.find((item) => item.name === account)?.balance ?? 0)
  ) {
    return {
      title: "Not enough balance",
      message: "A local transfer can’t exceed the source account’s saved balance.",
    };
  }
  if (!account || (type === "transfer" && !toAccount)) {
    return {
      title: "Add an account first",
      message: "Create a local account before recording a transaction.",
    };
  }
  return null;
}
