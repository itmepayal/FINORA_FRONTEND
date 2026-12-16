import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import Storage from "expo-sqlite/kv-store";
import { HIDDEN_FINANCIAL_AMOUNT } from "../utils/financial-display";
import type { Transaction, TransactionStoreState } from "./transactions.types";
import {
  initialAccounts, initialBills, initialBudgets, initialGoals, initialInvestments,
  initialLiabilities, initialSharedExpenses, initialTransactions, mergePersistedTransactionState,
} from "./transactions.fixtures";
import {
  fromPaise,
  isValidFinancialTransaction,
  toPaise,
  transactionDeltaForAccount,
} from "./transactions.helpers";

export * from "./transactions.types";
export * from "./transactions.helpers";
export { initialBudgets };

const id = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const isGoalAllocationRecord = (tx: Transaction) => tx.note?.startsWith("Goal allocation") ?? false;

export const useTransactions = create<TransactionStoreState>()(persist((set, get) => ({
  transactions: __DEV__ ? initialTransactions : [],
  openingBalance: __DEV__ ? 73580 : 0,
  budgets: __DEV__ ? initialBudgets : [],
  goals: __DEV__ ? initialGoals : [],
  bills: __DEV__ ? initialBills : [],
  accounts: __DEV__ ? initialAccounts : [],
  investments: __DEV__ ? initialInvestments : [],
  assets: [],
  liabilities: __DEV__ ? initialLiabilities : [],
  sharedExpenses: __DEV__ ? initialSharedExpenses : [],
  preferences: { notifications: false, upiTracking: false, appLock: false, hideBalance: false, cloudBackup: false, currency: "INR" },
  add: (item) => {
    if (!isValidFinancialTransaction({ ...item, id: "pending" })) return;
    set((state) => {
      const tx = { ...item, id: id("tx") };
      const accounts = state.accounts.map((a) => {
        const delta = transactionDeltaForAccount(tx, a.name, 1);
        return delta ? { ...a, balance: a.balance + delta } : a;
      });
      return { transactions: [tx, ...state.transactions], accounts };
    });
  },
  updateTransaction: (transactionId, item) => {
    let updated = false;
    set((state) => {
      const previous = state.transactions.find((t) => t.id === transactionId);
      if (!previous || isGoalAllocationRecord(previous)) return state;
      const next = { ...item, id: transactionId };
      if (!isValidFinancialTransaction(next)) return state;
      const accounts = state.accounts.map((a) => {
        const delta = transactionDeltaForAccount(previous, a.name, -1) + transactionDeltaForAccount(next, a.name, 1);
        return delta ? { ...a, balance: a.balance + delta } : a;
      });
      updated = true;
      return { transactions: state.transactions.map((t) => (t.id === transactionId ? next : t)), accounts };
    });
    return updated;
  },
  remove: (transactionId) => set((state) => {
    const tx = state.transactions.find((item) => item.id === transactionId);
    if (!tx || isGoalAllocationRecord(tx)) return state;
    return {
      transactions: state.transactions.filter((i) => i.id !== transactionId),
      accounts: state.accounts.map((a) => ({ ...a, balance: a.balance + transactionDeltaForAccount(tx, a.name, -1) })),
    };
  }),
  addBudget: (item) => {
    let added = false;
    set((state) => {
      if (!Number.isFinite(item.limit) || item.limit <= 0 || state.budgets.some((b) => b.period === item.period && b.category.trim().toLowerCase() === item.category.trim().toLowerCase())) return state;
      added = true;
      return { budgets: [...state.budgets, { ...item, category: item.category.trim(), id: id("budget") }] };
    });
    return added;
  },
  updateBudget: (budgetId, item) => {
    let updated = false;
    set((state) => {
      if (!state.budgets.some((b) => b.id === budgetId) || !Number.isFinite(item.limit) || item.limit <= 0 || state.budgets.some((b) => b.id !== budgetId && b.period === item.period && b.category.trim().toLowerCase() === item.category.trim().toLowerCase())) return state;
      updated = true;
      return { budgets: state.budgets.map((b) => (b.id === budgetId ? { ...item, category: item.category.trim(), id: budgetId } : b)) };
    });
    return updated;
  },
  removeBudget: (budgetId) => set((state) => ({ budgets: state.budgets.filter((b) => b.id !== budgetId) })),
  addGoal: (item) => set((state) => ({ goals: [{ ...item, id: id("goal") }, ...state.goals] })),
  updateGoal: (goalId, item) => {
    let updated = false;
    set((state) => {
      const prev = state.goals.find((g) => g.id === goalId);
      if (!prev || !Number.isFinite(item.target) || item.target < prev.saved) return state;
      updated = true;
      const renamed = prev.name !== item.name;
      return {
        goals: state.goals.map((g) => (g.id === goalId ? { ...item, id: goalId, saved: prev.saved } : g)),
        transactions: renamed ? state.transactions.map((t) => ({
          ...t,
          name: t.name === `Allocated to ${prev.name}` ? `Allocated to ${item.name}` : t.name === `Released from ${prev.name}` ? `Released from ${item.name}` : t.name,
          account: t.account === `Goal: ${prev.name}` ? `Goal: ${item.name}` : t.account,
          toAccount: t.toAccount === `Goal: ${prev.name}` ? `Goal: ${item.name}` : t.toAccount,
        })) : state.transactions,
      };
    });
    return updated;
  },
  removeGoal: (goalId) => set((state) => ({ goals: state.goals.filter((g) => g.id !== goalId) })),
  contributeToGoal: (goalId, accountId, amount) => {
    const s = get();
    const goal = s.goals.find((i) => i.id === goalId);
    const account = s.accounts.find((i) => i.id === accountId);
    if (!goal || !account || !Number.isFinite(amount) || amount <= 0 || amount > account.balance || amount > goal.target - goal.saved) return false;
    const tx: Transaction = { id: id("tx"), name: `Allocated to ${goal.name}`, category: "Transfer", date: new Date().toISOString(), amount, type: "transfer", icon: "Transfer", account: account.name, toAccount: `Goal: ${goal.name}`, note: "Goal allocation; account balance is unchanged." };
    set((c) => ({ goals: c.goals.map((i) => (i.id === goalId ? { ...i, saved: i.saved + amount } : i)), transactions: [tx, ...c.transactions] }));
    return true;
  },
  withdrawFromGoal: (goalId, accountId, amount) => {
    const s = get();
    const goal = s.goals.find((i) => i.id === goalId);
    const account = s.accounts.find((i) => i.id === accountId);
    if (!goal || !account || !Number.isFinite(amount) || amount <= 0 || amount > goal.saved) return false;
    const tx: Transaction = { id: id("tx"), name: `Released from ${goal.name}`, category: "Transfer", date: new Date().toISOString(), amount, type: "transfer", icon: "↩️", account: `Goal: ${goal.name}`, toAccount: account.name, note: "Goal allocation released; account balance is unchanged." };
    set((c) => ({ goals: c.goals.map((i) => (i.id === goalId ? { ...i, saved: i.saved - amount } : i)), transactions: [tx, ...c.transactions] }));
    return true;
  },
  addBill: (item) => set((s) => ({ bills: [{ ...item, id: id("bill") }, ...s.bills] })),
  updateBill: (billId, item) => set((s) => ({ bills: s.bills.map((b) => (b.id === billId ? { ...item, id: billId } : b)) })),
  removeBill: (billId) => set((s) => ({ bills: s.bills.filter((b) => b.id !== billId) })),
  markBillPaid: (billId, accountId) => {
    const s = get();
    const bill = s.bills.find((i) => i.id === billId && i.status === "upcoming");
    const account = s.accounts.find((i) => i.id === accountId);
    if (!bill || !account || account.balance < bill.amount) return false;
    const tx: Transaction = { id: id("tx"), name: bill.name, category: "Bills", date: new Date().toISOString(), amount: -Math.abs(bill.amount), type: "expense", icon: "⚡", account: account.name, paymentMethod: "Manual payment record", note: "Marked paid in Finora; payment is not initiated by the app." };
    set((c) => ({ bills: c.bills.map((i) => (i.id === billId ? { ...i, status: "paid", account: account.name } : i)), accounts: c.accounts.map((i) => (i.id === accountId ? { ...i, balance: i.balance - bill.amount } : i)), transactions: [tx, ...c.transactions] }));
    return true;
  },
  addAccount: (item) => set((s) => {
    const makePrimary = s.accounts.length === 0 ? true : Boolean(item.primary);
    return {
      accounts: [
        ...s.accounts.map((a) => ({ ...a, primary: makePrimary ? false : a.primary })),
        { ...item, primary: makePrimary, id: id("account") },
      ],
    };
  }),
  updateAccount: (accountId, item) => set((s) => {
    const prev = s.accounts.find((a) => a.id === accountId);
    if (!prev) return s;
    const renamed = prev.name !== item.name;
    const keepPrimary = item.primary || (prev.primary && s.accounts.length === 1);
    return {
      accounts: s.accounts.map((a) =>
        a.id === accountId
          ? { ...item, primary: keepPrimary, id: accountId }
          : keepPrimary
            ? { ...a, primary: false }
            : a,
      ),
      transactions: renamed ? s.transactions.map((t) => ({ ...t, account: t.account === prev.name ? item.name : t.account, toAccount: t.toAccount === prev.name ? item.name : t.toAccount })) : s.transactions,
      bills: renamed ? s.bills.map((b) => (b.account === prev.name ? { ...b, account: item.name } : b)) : s.bills,
    };
  }),
  removeAccount: (accountId) => set((s) => {
    const removed = s.accounts.find((a) => a.id === accountId);
    const remaining = s.accounts.filter((a) => a.id !== accountId);
    if (removed?.primary && remaining.length > 0 && !remaining.some((a) => a.primary)) {
      remaining[0] = { ...remaining[0], primary: true };
    }
    return { accounts: remaining };
  }),
  setPrimaryAccount: (accountId) => set((s) => ({ accounts: s.accounts.map((a) => ({ ...a, primary: a.id === accountId })) })),
  transferBetweenAccounts: (fromId, toId, amount, date, note) => {
    const s = get();
    const from = s.accounts.find((a) => a.id === fromId);
    const to = s.accounts.find((a) => a.id === toId);
    const amountPaise = toPaise(amount);
    if (!from || !to || fromId === toId || amountPaise <= 0 || amountPaise > toPaise(from.balance)) return false;
    if (s.transactions.some((i) => i.type === "transfer" && i.name === "Account transfer" && i.account === from.name && i.toAccount === to.name && toPaise(i.amount) === amountPaise && i.date.slice(0, 10) === date.slice(0, 10) && (i.note ?? "") === (note?.trim() ?? ""))) return false;
    const tx: Transaction = { id: id("tx"), name: "Account transfer", category: "Transfer", date, amount: fromPaise(amountPaise), type: "transfer", icon: "⇄", account: from.name, toAccount: to.name, note: note?.trim() || undefined };
    set((c) => ({ accounts: c.accounts.map((a) => (a.id === fromId ? { ...a, balance: fromPaise(toPaise(a.balance) - amountPaise) } : a.id === toId ? { ...a, balance: fromPaise(toPaise(a.balance) + amountPaise) } : a)), transactions: [tx, ...c.transactions] }));
    return true;
  },
  addInvestment: (item) => set((s) => ({ investments: [{ ...item, id: id("investment") }, ...s.investments] })),
  updateInvestment: (invId, item) => set((s) => ({ investments: s.investments.map((i) => (i.id === invId ? { ...item, id: invId } : i)) })),
  removeInvestment: (invId) => set((s) => ({ investments: s.investments.filter((i) => i.id !== invId) })),
  addAsset: (item) => set((s) => ({ assets: [{ ...item, id: id("asset") }, ...s.assets] })),
  updateAsset: (assetId, item) => set((s) => ({ assets: s.assets.map((a) => (a.id === assetId ? { ...item, id: assetId } : a)) })),
  removeAsset: (assetId) => set((s) => ({ assets: s.assets.filter((a) => a.id !== assetId) })),
  addLiability: (item) => set((s) => ({ liabilities: [{ ...item, id: id("liability") }, ...s.liabilities] })),
  updateLiability: (lId, item) => set((s) => ({ liabilities: s.liabilities.map((l) => (l.id === lId ? { ...item, id: lId } : l)) })),
  removeLiability: (lId) => set((s) => ({ liabilities: s.liabilities.filter((l) => l.id !== lId) })),
  addSharedExpense: (item) => set((s) => ({ sharedExpenses: [{ ...item, id: id("split") }, ...s.sharedExpenses] })),
  updateSharedExpense: (eId, item) => set((s) => ({ sharedExpenses: s.sharedExpenses.map((e) => (e.id === eId ? { ...item, id: eId } : e)) })),
  removeSharedExpense: (eId) => set((s) => ({ sharedExpenses: s.sharedExpenses.filter((e) => e.id !== eId) })),
  settleShare: (eId, shareId) => {
    const exp = get().sharedExpenses.find((i) => i.id === eId);
    const share = exp?.shares.find((i) => i.id === shareId);
    if (!exp || !share || share.settled) return false;
    set((s) => ({ sharedExpenses: s.sharedExpenses.map((i) => (i.id === eId ? { ...i, shares: i.shares.map((e) => (e.id === shareId ? { ...e, settled: true } : e)) } : i)) }));
    return true;
  },
  setOpeningBalance: (nextOpeningBalance) =>
    set((state) => {
      const nextPaise = toPaise(nextOpeningBalance);
      const prevPaise = toPaise(state.openingBalance);
      const deltaPaise = nextPaise - prevPaise;
      const primaryIndex = state.accounts.findIndex((a) => a.primary);
      const targetIndex = primaryIndex >= 0 ? primaryIndex : 0;
      const accounts =
        state.accounts.length > 0 && deltaPaise !== 0
          ? state.accounts.map((a, idx) =>
              idx === targetIndex ? { ...a, balance: fromPaise(toPaise(a.balance) + deltaPaise) } : a,
            )
          : state.accounts;
      return { openingBalance: fromPaise(nextPaise), accounts };
    }),
  setPreference: (key, value) => set((s) => ({ preferences: { ...s.preferences, [key]: value } })),
}), {
  name: "finora-local-state-v1",
  version: 2,
  storage: createJSONStorage(() => Storage),
  merge: mergePersistedTransactionState,
  migrate: (persistedState: unknown) => {
    const state = persistedState as Partial<TransactionStoreState> | null | undefined;
    if (!state || typeof state !== "object") return persistedState as TransactionStoreState;
    const accounts = Array.isArray(state.accounts) ? state.accounts : [];
    const transactions = Array.isArray(state.transactions) ? state.transactions : [];
    const openingPaise = toPaise(typeof state.openingBalance === "number" ? state.openingBalance : 0);

    if (accounts.length > 0) {
      const lifetimeNetPaise = transactions.reduce((total, item) => {
        if (!isValidFinancialTransaction(item)) return total;
        const type = item.type ?? (item.amount >= 0 ? "income" : "expense");
        if (type === "income") return total + toPaise(Math.abs(item.amount));
        if (type === "expense") return total - toPaise(Math.abs(item.amount));
        return total;
      }, 0);
      const expectedPaise = openingPaise + lifetimeNetPaise;
      const accountsSumPaise = accounts.reduce((sum, a) => sum + toPaise(a.balance), 0);
      const diffPaise = expectedPaise - accountsSumPaise;
      if (diffPaise !== 0) {
        const primaryIndex = accounts.findIndex((a) => a.primary);
        const targetIndex = primaryIndex >= 0 ? primaryIndex : 0;
        accounts[targetIndex] = {
          ...accounts[targetIndex],
          balance: fromPaise(toPaise(accounts[targetIndex].balance) + diffPaise),
        };
      }
    }

    return {
      ...state,
      openingBalance: fromPaise(openingPaise),
      accounts,
    } as TransactionStoreState;
  },
}));

export function formatCurrency(amount: number) {
  if (useTransactions.getState().preferences.hideBalance) return HIDDEN_FINANCIAL_AMOUNT;
  return `₹${Math.abs(amount).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}
