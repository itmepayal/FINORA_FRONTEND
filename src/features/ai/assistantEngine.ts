import { useTransactions } from "../../store/transactions";

type State = ReturnType<typeof useTransactions.getState>;
type Transaction = State["transactions"][number];
type Budget = State["budgets"][number];

export const SUGGESTIONS = [
  "Total kharch kitna hua?",
  "Food budget kitna bacha?",
  "Bachat kaise badhaun?",
];

export function toWords(value: string) {
  return ` ${value
    .toLowerCase()
    .split(/[\s?.,!&/()\-]+/)
    .filter(Boolean)
    .join(" ")} `;
}

export function sumAmounts(items: Transaction[]) {
  return items.reduce((total, item) => total + Math.abs(item.amount), 0);
}

export function inCategory(items: Transaction[], category: string) {
  const target = category.toLowerCase();
  return items.filter((item) => item.category.toLowerCase() === target);
}

export function findBudget(budgets: Budget[], category: string) {
  const target = category.toLowerCase();
  return budgets.find((budget) => budget.category.toLowerCase() === target);
}

function topCategory(items: Transaction[]) {
  const totals = new Map<string, number>();
  items.forEach((item) => {
    totals.set(item.category, (totals.get(item.category) ?? 0) + Math.abs(item.amount));
  });
  return [...totals].sort((a, b) => b[1] - a[1])[0];
}

export function formatTime(timestamp: number) {
  return new Date(timestamp).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

type AnswerContext = {
  expenses: Transaction[];
  budgets: Budget[];
  categories: string[];
  money: (value: number) => string;
};

export function buildAnswer(question: string, { expenses, budgets, categories, money }: AnswerContext) {
  const words = toWords(question);
  const has = (pattern: RegExp) => pattern.test(words);
  const asksSpend = has(/ (kharch|kharcha|kharche|spend|spent|expense|expenses) /);

  if (has(/ (pichle|pichhle|last|previous|aaj|today|kal|yesterday|week|hafte|saal|year) /)) {
    return "Abhi main sirf is mahine ke kharche ka hisaab bata sakta hoon.";
  }
  if (has(/ (bill|bills) /) && !asksSpend) {
    return 'Apne bills dekhne ke liye neeche "Bills dikhao" dabayein.';
  }
  if (has(/ (bachat|bachaun|bachayen|save|saving|savings) /)) {
    const top = topCategory(expenses);
    if (!top) return "Is mahine koi kharch record nahi hai. Pehle kuch expenses add karein.";
    return `Is mahine sabse zyada kharch ${top[0]} pe hua: ${money(top[1])}. Is category ka budget set karke shuruaat karein.`;
  }

  const category =
    categories.find((name) => words.includes(toWords(name))) ??
    (has(/ (khana|khane) /) ? "Food" : undefined);

  if (category) {
    const spent = sumAmounts(inCategory(expenses, category));
    const limit = findBudget(budgets, category)?.limit ?? 0;
    const base = `Is mahine ${category} pe ${money(spent)} kharch hua.`;
    if (limit <= 0) return `${base} Iska budget set nahi hai.`;
    return spent > limit
      ? `${base} Budget se ${money(spent - limit)} zyada.`
      : `${base} Budget mein ${money(limit - spent)} bacha hai.`;
  }

  if (has(/ budget /)) {
    if (budgets.length === 0) return 'Abhi koi budget set nahi hai. "Budget banao" se shuru karein.';
    return budgets
      .map((budget) => `${budget.category}: ${money(sumAmounts(inCategory(expenses, budget.category)))} / ${money(budget.limit)}`)
      .join("\n");
  }

  if (has(/ (pe|par|on) /) && !has(/ (total|kul) /)) {
    return "Is category ka koi record nahi mila.";
  }
  if (asksSpend || has(/ (total|kul) /)) {
    return `Is mahine ab tak kul kharch ${money(sumAmounts(expenses))} hai.`;
  }
  return "Ye main abhi samajh nahi paaya. Kharch, budget, bachat ya bills ke baare mein poochein.";
}
