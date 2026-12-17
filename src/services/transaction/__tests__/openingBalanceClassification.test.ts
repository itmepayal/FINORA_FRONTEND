import {
  classifyLedgerTransaction,
  getLedgerTransactionLabel,
  mapBackendTransactionToUi,
} from "../transaction.service";
import {
  getFinancialTotals,
  transactionType,
} from "../../../store/transactions.helpers";
import type { BackendTransaction } from "../transaction.types";

describe("Opening Balance & Ledger Transaction Classification", () => {
  it("maps opening_balance to neutral transfer UI type with Opening Balance label (never income or expense)", () => {
    const backendTx: BackendTransaction = {
      _id: "tx-open-1",
      userId: "u1",
      accountId: "acc-1",
      categoryId: "",
      type: "opening_balance",
      status: "posted",
      amount: 50000,
      amountPaise: 5000000,
      currency: "INR",
      name: "Opening balance: HDFC Savings",
      occurredAt: new Date().toISOString(),
    };

    const uiTx = mapBackendTransactionToUi(backendTx);
    expect(uiTx.type).toBe("transfer");
    expect(uiTx.ledgerType).toBe("opening_balance");
    expect(uiTx.category).toBe("Opening Balance");
    expect(uiTx.amount).toBe(50000);
    expect(transactionType(uiTx)).toBe("transfer");
  });

  it("maps adjustment and unknown types neutrally without defaulting to expense", () => {
    const adjDown = classifyLedgerTransaction({
      type: "adjustment",
      amount: 250,
      fromAccountId: "acc-1",
      toAccountId: null,
    });
    expect(adjDown.uiType).toBe("transfer");
    expect(adjDown.isNeutral).toBe(true);
    expect(adjDown.isAggregateIncome).toBe(false);
    expect(adjDown.isAggregateExpense).toBe(false);
    expect(adjDown.signedAmount).toBe(-250);
    expect(getLedgerTransactionLabel("adjustment")).toBe("Balance Adjustment");

    const unknown = classifyLedgerTransaction({
      type: "future_ledger_event",
      amount: 100,
    });
    expect(unknown.uiType).toBe("transfer");
    expect(unknown.isNeutral).toBe(true);
    expect(getLedgerTransactionLabel("future_ledger_event")).toBe(
      "Future Ledger Event",
    );
  });

  it("does not double-count Opening Balance in fallback getFinancialTotals (₹50,000 + ₹10,000 - ₹5,000 = ₹55,000)", () => {
    const now = new Date();
    const openingTx = mapBackendTransactionToUi({
      _id: "tx-open",
      userId: "u1",
      accountId: "acc-1",
      categoryId: "",
      type: "opening_balance",
      amount: 50000,
      currency: "INR",
      name: "Opening balance: HDFC",
      occurredAt: now.toISOString(),
    });
    const incomeTx = mapBackendTransactionToUi({
      _id: "tx-inc",
      userId: "u1",
      accountId: "acc-1",
      categoryId: { _id: "c1", name: "Salary", icon: "briefcase", kind: "income" },
      type: "income",
      amount: 10000,
      currency: "INR",
      name: "Salary",
      occurredAt: now.toISOString(),
    });
    const expenseTx = mapBackendTransactionToUi({
      _id: "tx-exp",
      userId: "u1",
      accountId: "acc-1",
      categoryId: { _id: "c2", name: "Food", icon: "utensils", kind: "expense" },
      type: "expense",
      amount: 5000,
      currency: "INR",
      name: "Groceries",
      occurredAt: now.toISOString(),
    });

    const totals = getFinancialTotals([openingTx, incomeTx, expenseTx], 50000, now);
    expect(totals.income).toBe(10000);
    expect(totals.expenses).toBe(5000);
    expect(totals.balance).toBe(55000);
  });
});
