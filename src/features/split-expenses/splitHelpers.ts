import type { SharedExpense, SplitShare } from "../../store/transactions";
import type {
  CreateSplitPayload,
  SplitSharePayload,
} from "../../services/splits/splits.types";
import { formatDate, parseMoney } from "../../components/shared/ManagementScreenShared";

const toPaise = (amount: number): number => Math.round((amount || 0) * 100);
const fromPaise = (paise: number): number => Math.round(paise) / 100;

export function buildSplitExpenseRecord({
  title,
  total,
  people,
  values,
  mode,
  direction,
  editing,
}: {
  title: string;
  total: string;
  people: string;
  values: string;
  mode: SharedExpense["mode"];
  direction: SplitShare["direction"];
  editing: SharedExpense | null;
}):
  | { ok: true; record: Omit<SharedExpense, "id">; payload: CreateSplitPayload }
  | { ok: false; title: string; message: string } {
  const totalAmount = parseMoney(total);
  const totalPaise = toPaise(totalAmount);
  const names = people
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);

  if (!title.trim() || !Number.isFinite(totalAmount) || totalPaise <= 0 || names.length === 0) {
    return {
      ok: false,
      title: "Check expense details",
      message: "Add a title, positive total, and at least one participant.",
    };
  }

  let sharePaiseList: number[] = [];
  let apiShares: SplitSharePayload[] = [];

  if (mode === "equal") {
    const basePaise = Math.floor(totalPaise / names.length);
    let remainder = totalPaise - basePaise * names.length;
    sharePaiseList = names.map(() => {
      const extra = remainder > 0 ? 1 : 0;
      if (remainder > 0) remainder -= 1;
      return basePaise + extra;
    });
    apiShares = names.map((participantName, i) => ({
      participantName,
      direction,
      settled:
        editing?.shares.find((share) => share.person === participantName)
          ?.settled ?? false,
      amount: fromPaise(sharePaiseList[i]),
    }));
  } else if (mode === "percentage") {
    const percentages = values.split(",").map(parseMoney);
    const pctSum = percentages.reduce((a, b) => a + b, 0);
    if (
      percentages.length !== names.length ||
      percentages.some((v) => !Number.isFinite(v) || v <= 0 || v > 100) ||
      Math.abs(pctSum - 100) > 0.01
    ) {
      return {
        ok: false,
        title: "Percentages must total 100%",
        message: "Enter one positive percentage per participant, separated by commas.",
      };
    }
    sharePaiseList = percentages.map((pct) => Math.round((totalPaise * pct) / 100));
    const diffPaise = totalPaise - sharePaiseList.reduce((a, b) => a + b, 0);
    if (diffPaise !== 0) {
      sharePaiseList[sharePaiseList.length - 1] += diffPaise;
    }
    apiShares = names.map((participantName, i) => ({
      participantName,
      percentage: percentages[i],
      direction,
      settled:
        editing?.shares.find((share) => share.person === participantName)
          ?.settled ?? false,
    }));
  } else {
    const customAmounts = values.split(",").map(parseMoney);
    sharePaiseList = customAmounts.map(toPaise);
    const sumPaise = sharePaiseList.reduce((a, b) => a + b, 0);
    if (
      customAmounts.length !== names.length ||
      customAmounts.some((v) => !Number.isFinite(v) || v <= 0) ||
      sumPaise > totalPaise
    ) {
      return {
        ok: false,
        title: "Shares exceed or mismatch total",
        message:
          "Enter one positive amount per participant; shares cannot exceed the expense total.",
      };
    }
    apiShares = names.map((participantName, i) => ({
      participantName,
      amount: fromPaise(sharePaiseList[i]),
      direction,
      settled:
        editing?.shares.find((share) => share.person === participantName)
          ?.settled ?? false,
    }));
  }

  const shareItems = names.map((person, i) => ({
    id: editing?.shares[i]?.id ?? `share-${Date.now()}-${i}`,
    person,
    amount: fromPaise(sharePaiseList[i]),
    settled:
      editing?.shares.find((share) => share.person === person)?.settled ?? false,
    direction,
  }));

  return {
    ok: true,
    record: {
      title: title.trim(),
      total: fromPaise(totalPaise),
      date: editing?.date ?? formatDate(new Date()),
      mode,
      shares: shareItems,
    },
    payload: {
      title: title.trim(),
      totalAmount: fromPaise(totalPaise),
      splitMode: mode,
      shares: apiShares,
    },
  };
}
