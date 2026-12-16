import { Platform } from "react-native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import type { Transaction } from "../store/transactions";
import { transactionType } from "../store/transactions";

function escapeCsv(value: string, formulaSafe = true) {
  const safeValue = formulaSafe && /^[=+@\-\t\r]/.test(value) ? `'${value}` : value;
  return `"${safeValue.replaceAll('"', '""')}"`;
}

function amountForExport(transaction: Transaction) {
  return transactionType(transaction) === "expense" ? -Math.abs(transaction.amount) : Math.abs(transaction.amount);
}

function csvFor(transactions: Transaction[]) {
  const rows = [["Date", "Type", "Description", "Category", "Account", "Amount (INR)"]];
  for (const transaction of transactions) {
    rows.push([
      new Date(transaction.date).toISOString().slice(0, 10),
      transactionType(transaction),
      transaction.name,
      transaction.category,
      transaction.account ?? "",
      String(amountForExport(transaction)),
    ]);
  }
  return rows.map((row) => row.map((cell, index) => escapeCsv(String(cell), index !== 5)).join(",")).join("\r\n");
}

function htmlFor(transactions: Transaction[], periodLabel: string) {
  const rows = transactions.map((transaction) => `<tr><td>${new Date(transaction.date).toLocaleDateString("en-IN")}</td><td>${transactionType(transaction)}</td><td>${escapeHtml(transaction.name)}</td><td>${escapeHtml(transaction.category)}</td><td>${escapeHtml(transaction.account ?? "")}</td><td>${amountForExport(transaction).toLocaleString("en-IN")}</td></tr>`).join("");
  const income = transactions.reduce((sum, item) => sum + (transactionType(item) === "income" ? item.amount : 0), 0);
  const expenses = transactions.reduce((sum, item) => sum + (transactionType(item) === "expense" ? Math.abs(item.amount) : 0), 0);
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{font-family:Arial,sans-serif;color:#10211a;padding:24px}h1{color:#006b41}p{color:#52645f}.summary{display:flex;gap:28px;margin:20px 0}table{width:100%;border-collapse:collapse;font-size:12px}th{background:#10211a;color:#f2f7f4;text-align:left}th,td{padding:9px;border:1px solid #d5e3dc}td:last-child{text-align:right}.positive{color:#087a4f}</style></head><body><h1>Finora · Financial report</h1><p>${escapeHtml(periodLabel)} · Generated ${new Date().toLocaleDateString("en-IN")}</p><div class="summary"><div><b>Income</b><br>₹${income.toLocaleString("en-IN")}</div><div><b>Expenses</b><br>₹${expenses.toLocaleString("en-IN")}</div><div><b>Saved</b><br>₹${(income - expenses).toLocaleString("en-IN")}</div></div><table><thead><tr><th>Date</th><th>Type</th><th>Description</th><th>Category</th><th>Account</th><th>Amount (INR)</th></tr></thead><tbody>${rows}</tbody></table></body></html>`;
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] ?? character);
}

function fileBaseName(periodLabel: string) {
  return `Finora_Report_${periodLabel.replace(/[^A-Za-z0-9]+/g, "_")}_${Date.now()}`;
}

export async function exportExcelCompatibleCsv(transactions: Transaction[], periodLabel: string) {
  if (transactions.length === 0) throw new Error("There are no transactions in the selected period.");
  const filename = `${fileBaseName(periodLabel)}.csv`;
  const content = csvFor(transactions);
  if (Platform.OS === "web") {
    const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
    return;
  }
  const FileSystem = await import("expo-file-system");
  const file = new FileSystem.File(FileSystem.Paths.cache, filename);
  file.create({ overwrite: true });
  await file.write(content);
  if (!(await Sharing.isAvailableAsync())) throw new Error("File sharing is not available on this device.");
  await Sharing.shareAsync(file.uri, { mimeType: "text/csv", UTI: "public.comma-separated-values-text", dialogTitle: "Export Finora report" });
}

export async function exportPdf(transactions: Transaction[], periodLabel: string) {
  if (transactions.length === 0) throw new Error("There are no transactions in the selected period.");
  const html = htmlFor(transactions, periodLabel);
  if (Platform.OS === "web") {
    await Print.printAsync({ html });
    return;
  }
  const { uri } = await Print.printToFileAsync({ html });
  if (!(await Sharing.isAvailableAsync())) throw new Error("File sharing is not available on this device.");
  await Sharing.shareAsync(uri, { mimeType: "application/pdf", UTI: "com.adobe.pdf", dialogTitle: "Export Finora PDF report" });
}
