import { SairaText as Text } from "../SairaText";import { ScrollView, StyleSheet, View } from "react-native";import * as SecureStore from "expo-secure-store";import { type Transaction } from "../../store/transactions";import { Action, Title } from "../ui";import { fontFamily, colors, radius, sizes, spacing, typography } from "../../theme";


import { formatFinancialAmount } from "../../utils/financial-display";
import { formatCurrency } from "../../store/transactions";

export const C = colors.onboarding;

export const t = { color: C.text, fontFamily: fontFamily.regular } as const;

export const SKEY = "finora-lock-pin-v1";

export const RKEY = "finora-lock-retry-v1";

export const READ_KEY = "finora-notification-read-v1";

export const PIN_DOTS = [0, 1, 2, 3, 4, 5];

export const currentTime = () => Date.now();

export const PIN_KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"];

export let updateGate: ((value: boolean) => void) | undefined;

export function setFinoraUnlocked(value: boolean) { updateGate?.(value); }

export function registerFinoraGate(setter: (value: boolean) => void) { updateGate = setter; return () => { if (updateGate === setter) updateGate = undefined; }; }

export async function hasFinoraPin() { return Boolean(await SecureStore.getItemAsync(SKEY)); }


export function Header({ title }: { title: string }) { return <Title title={title} back fallback="/(tabs)" />; }

export function parseCsv(text: string, defaultAccount?: string): Omit<Transaction,"id">[] {
  const rows: string[][] = []; let row: string[] = []; let cell = ""; let quoted = false;
  for (let i=0;i<text.length;i++) { const ch=text[i]; if(ch==='"' && text[i+1]==='"' && quoted){cell+='"';i++;} else if(ch==='"') quoted=!quoted; else if(ch===","&&!quoted){row.push(cell.trim());cell="";} else if((ch==="\n"||ch==="\r")&&!quoted){ if(ch==="\r"&&text[i+1]==="\n")i++; row.push(cell.trim());if(row.some(Boolean))rows.push(row);row=[];cell="";} else cell+=ch; }
  if (quoted) throw new Error("The CSV contains an unclosed quoted field.");
  row.push(cell.trim()); if(row.some(Boolean))rows.push(row);
  if(rows.length<2) throw new Error("The CSV has no transaction rows.");
  const headers=rows[0].map(x=>x.toLowerCase().replace(/[^a-z]/g,""));
  if (rows.slice(1).some((row) => row.length !== headers.length)) throw new Error("The CSV has rows with a different number of columns than its header.");
  const at=(...names:string[])=>headers.findIndex(x=>names.includes(x));
  const name=at("name","description","merchant","title"), amount=at("amount","value"), date=at("date"), category=at("category"), type=at("type");
  if(name<0||amount<0||date<0) throw new Error("CSV needs Date, Name/Description and Amount columns.");
  return rows.slice(1).map((r,i)=>{
    const rowNumber = i + 2;
    const n = r[name]?.trim();
    const rawAmount = (r[amount] ?? "").trim().replace(/^₹\s*/, "");
    if (!/^-?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(rawAmount)) {
      throw new Error(`Invalid amount on CSV row ${rowNumber}. Use a number with up to two decimal places.`);
    }
    const val = Number(rawAmount.replace(/,/g, ""));
    const parsedDate = parseCsvDate(r[date] ?? "");
    if (!n || !Number.isFinite(val) || val === 0 || !parsedDate) {
      throw new Error(`Invalid transaction on CSV row ${rowNumber}. Check the name, amount and date.`);
    }
    const kind = (type >= 0 ? r[type]?.trim().toLowerCase() : "") || (val < 0 ? "expense" : "income");
    if (kind === "transfer") {
      throw new Error(`Transfers are not supported by CSV import (row ${rowNumber}); import income or expenses only.`);
    }
    if (kind !== "expense" && kind !== "income") {
      throw new Error(`Unsupported transaction type on CSV row ${rowNumber}.`);
    }
    const txType = kind as "expense" | "income";
    return {name:n, amount:txType === "expense" ? -Math.abs(val) : Math.abs(val), date:parsedDate.toISOString(), category:category>=0&&r[category]?r[category]:txType === "income" ? "Income" : "Others", type:txType, icon:"•", account:defaultAccount, paymentMethod:"Imported CSV"};
  });
}

function parseCsvDate(value: string): Date | null {
  const input = value.trim();
  const isoDate = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input);
  if (isoDate) {
    const [, year, month, day] = isoDate;
    const date = new Date(Number(year), Number(month) - 1, Number(day));
    return date.getFullYear() === Number(year) && date.getMonth() === Number(month) - 1 && date.getDate() === Number(day) ? date : null;
  }
  const localDate = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(input);
  if (localDate) {
    const [, day, month, year] = localDate;
    const date = new Date(Number(year), Number(month) - 1, Number(day));
    return date.getFullYear() === Number(year) && date.getMonth() === Number(month) - 1 && date.getDate() === Number(day) ? date : null;
  }
  // Accept ISO timestamps only; locale-dependent Date.parse formats are ambiguous.
  const isoTimestamp = /^(\d{4})-(\d{2})-(\d{2})T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:?\d{2})$/.exec(input);
  if (!isoTimestamp) return null;
  const date = new Date(input);
  const [, year, month, day] = isoTimestamp;
  return !Number.isNaN(date.getTime()) && date.getUTCFullYear() === Number(year) && date.getUTCMonth() === Number(month) - 1 && date.getUTCDate() === Number(day) ? date : null;
}

export const duplicateKey=(x:Pick<Transaction,"name"|"amount"|"date"|"type"|"account">)=>{
  const date = new Date(x.date);
  const localDate = Number.isNaN(date.getTime()) ? x.date.slice(0,10) : `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
  return `${x.name.trim().toLowerCase()}|${Math.abs(x.amount).toFixed(2)}|${localDate}|${x.type ?? (x.amount < 0 ? "expense" : "income")}|${x.account?.trim().toLowerCase() ?? ""}`;
};

export function ModalPreview({rows,onCancel,onConfirm,hideAmounts=false}:{rows:Omit<Transaction,"id">[];onCancel:()=>void;onConfirm:()=>void;hideAmounts?:boolean}) { return rows.length? <View style={styles.modal}><View style={styles.preview}><Text style={styles.h2}>Review import · {rows.length} rows</Text><ScrollView style={{maxHeight:300}}>{rows.map((r,i)=><Text key={`${r.date}-${r.name}-${i}`} style={styles.muted}>{r.date.slice(0,10)} · {r.name} · {formatFinancialAmount(r.amount, hideAmounts, formatCurrency)}</Text>)}</ScrollView><Action title="Import transactions" onPress={onConfirm}/><Action title="Cancel" secondary onPress={onCancel}/></View></View>:null; }


export type Notice={id:string;title:string;body:string;date:number;data:Record<string,unknown>};


export const styles=StyleSheet.create({header:{height:sizes.touchTarget,flexDirection:"row",alignItems:"center",gap:spacing.md},headerTitle:{...t,...typography.title,flex:1},emptyWrap:{flex:1,justifyContent:"center",alignItems:"center",gap:spacing.md,paddingHorizontal:spacing.xl},bigIcon:{width:96,height:96,borderRadius:radius.pill,backgroundColor:C.surface,alignItems:"center",justifyContent:"center",marginBottom:spacing.sm},h2:{...t,...typography.heading4,textAlign:"center"},mutedCenter:{color:C.muted,...typography.bodySmall,textAlign:"center"},actions:{gap:spacing.sm,paddingBottom:spacing.md},warningCard:{width:"100%",borderColor:colors.warning,backgroundColor:colors.cardNeutral,marginTop:spacing.sm},modal:{...StyleSheet.absoluteFill,backgroundColor:colors.modalOverlay,justifyContent:"center",padding:spacing.screen},preview:{backgroundColor:C.card,borderColor:C.border,borderWidth:1,borderRadius:radius.card,padding:spacing.lg,gap:spacing.md},muted:{color:C.muted,...typography.caption,paddingVertical:spacing.xs},lock:{flex:1,backgroundColor:C.background,paddingHorizontal:spacing.xl,paddingTop:spacing.xxxl,paddingBottom:spacing.screen,justifyContent:"space-between"},lockBrand:{alignItems:"center",gap:spacing.sm},dots:{flexDirection:"row",gap:spacing.sm,marginVertical:spacing.sm},dot:{width:7,height:7,borderRadius:4,backgroundColor:C.border},dotActive:{backgroundColor:C.primary},fingerprint:{padding:spacing.sm},lockError:{color:colors.warning,...typography.caption,textAlign:"center"},pad:{alignSelf:"center",width:"100%",maxWidth:310,flexDirection:"row",flexWrap:"wrap",justifyContent:"space-around"},key:{width:"31%",height:62,alignItems:"center",justifyContent:"center"},keyText:{...t,fontFamily:fontFamily.medium,fontSize:24,lineHeight:30},noticeTools:{alignItems:"flex-end",paddingBottom:spacing.xs},section:{...t,...typography.label},notice:{flexDirection:"row",alignItems:"center",gap:spacing.md,padding:spacing.md,borderColor:C.border},unread:{backgroundColor:colors.cardElevated},noticeIcon:{width:34,height:34,borderRadius:radius.sm,backgroundColor:colors.primarySoft,alignItems:"center",justifyContent:"center"},noticeTitle:{...t,fontFamily:fontFamily.semiBold,fontSize:13,lineHeight:18},noticeBody:{color:C.muted,...typography.bodySmall},noticeDate:{color:C.muted,...typography.small,marginTop:spacing.xxs},unreadDot:{width:7,height:7,borderRadius:4,backgroundColor:C.primary}});
