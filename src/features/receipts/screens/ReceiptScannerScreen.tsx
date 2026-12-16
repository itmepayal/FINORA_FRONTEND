import { formatFinancialAmount } from "../../../utils/financial-display";
import { SairaText as Text } from "../../../components/SairaText";import { useRef, useState } from "react";import { Image, StyleSheet, View } from "react-native";import { CameraView, useCameraPermissions } from "expo-camera";import { Bell, Camera, Check, ScanLine } from "lucide-react-native";import { Action, Card, Chip, FormInput, Screen, Title } from "../../../components/ui";import { useFeedback } from "../../../components/FeedbackProvider";import { formatCurrency, useTransactions } from "../../../store/transactions";import { colors } from "../../../theme";import { transactionAmountColor } from "../../../utils/transaction-presentation";import { todayIso, parseMoney, isPositive, IconButton, AccountPicker, styles } from "../../../components/shared/FeatureScreenShared";



export function ReceiptScannerScreen() {
  const hideBalance = useTransactions((state) => state.preferences.hideBalance);
  const money = (amount: number) => formatFinancialAmount(amount, hideBalance, formatCurrency);
  const cameraRef = useRef<CameraView>(null);
  const transactions = useTransactions((state) => state.transactions);
  const accounts = useTransactions((state) => state.accounts);
  const addTransaction = useTransactions((state) => state.add);
  const { showMessage } = useFeedback();
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraReady, setCameraReady] = useState(false);
  const [torch, setTorch] = useState(false);
  const [receiptUri, setReceiptUri] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [merchant, setMerchant] = useState("");
  const [category, setCategory] = useState("Food");
  const [date, setDate] = useState(todayIso());
  const [accountId, setAccountId] = useState(accounts.find((item) => item.primary)?.id ?? accounts[0]?.id ?? "");
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const capture = async () => {
    if (!cameraReady || !cameraRef.current) return;
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.8 });
      if (photo?.uri) setReceiptUri(photo.uri);
    } catch {
      showMessage({ title: "Couldn’t capture receipt", message: "Check camera access and try again.", variant: "error" });
    }
  };
  const save = () => {
    const account = accounts.find((item) => item.id === accountId);
    const receiptDate = new Date(`${date}T00:00:00`);
    const localDate = `${receiptDate.getFullYear()}-${String(receiptDate.getMonth() + 1).padStart(2, "0")}-${String(receiptDate.getDate()).padStart(2, "0")}`;
    if (savingRef.current) return;
    if (!account || !isPositive(amount) || !merchant.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(receiptDate.getTime()) || localDate !== date) {
      showMessage({ title: "Complete receipt details", message: "Enter the merchant, positive amount, valid calendar date, and account before saving.", variant: "warning" }); return;
    }
    savingRef.current = true;
    setSaving(true);
    addTransaction({ name: merchant.trim(), category, date: `${date}T12:00:00`, amount: -parseMoney(amount), type: "expense", icon: category, account: account.name, paymentMethod: "Receipt", receiptUri: receiptUri ?? undefined, note: "Receipt details entered manually." });
    setSaving(false); savingRef.current = false; setReceiptUri(null); setAmount(""); setMerchant(""); setDate(todayIso());
    showMessage({ title: "Expense saved", message: "The receipt image is kept as a local device URI; it may not survive cache cleanup.", variant: "success" });
  };
  const recent = transactions.filter((item) => item.receiptUri).slice(0, 3);
  return <Screen>
    <Title title="Scan receipt" back fallback="/(tabs)" right={<IconButton label="Toggle torch" onPress={() => setTorch((value) => !value)}><Bell size={18} color={torch ? colors.warning : colors.textSecondary}/></IconButton>}/>
    <Text style={styles.muted}>Capture a receipt, then review and enter the details yourself. Automatic OCR is not configured.</Text>
    {receiptUri ? <View style={styles.cameraFrame}><Image source={{ uri: receiptUri }} resizeMode="contain" style={styles.receiptImage}/></View> : permission?.granted ? <View style={styles.cameraFrame}><CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="back" enableTorch={torch} onCameraReady={() => setCameraReady(true)}/><View pointerEvents="none" style={styles.scanFrame}/></View> : <Card style={styles.cameraPrompt}><Camera size={32} color={colors.primary}/><Text style={styles.cardTitle}>Camera access</Text><Text style={styles.muted}>Allow camera access to take a receipt photo. You can also save an expense without a photo.</Text>{permission?.canAskAgain ? <Action title="Allow camera" onPress={() => { void requestPermission(); }}/> : <Text style={styles.caption}>Enable camera access in device settings to capture receipts.</Text>}</Card>}
    <View style={styles.actionRow}>{receiptUri ? <><Action title="Retake" secondary onPress={() => { setReceiptUri(null); setCameraReady(false); }}/><Action title="Remove photo" secondary onPress={() => setReceiptUri(null)}/></> : permission?.granted ? <Action title={cameraReady ? "Capture receipt" : "Opening camera…"} disabled={!cameraReady} onPress={() => void capture()} icon={<ScanLine size={18} color={colors.onPrimary}/>}/> : null}</View>
    <Card><Text style={styles.sectionHeading}>Review expense details</Text><FormInput label="Merchant" value={merchant} onChangeText={setMerchant} placeholder="Fresh Mart" maxLength={60}/><FormInput label="Amount (₹)" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" secureTextEntry={hideBalance} placeholder="845"/><Text style={styles.fieldLabel}>Category</Text><View style={styles.pickerList}>{["Food", "Transport", "Shopping", "Bills", "Health", "Other"].map((item) => <Chip key={item} text={item} active={category === item} onPress={() => setCategory(item)}/>)}</View><FormInput label="Date (YYYY-MM-DD)" value={date} onChangeText={setDate} placeholder={todayIso()}/><Text style={styles.fieldLabel}>Paid from</Text><AccountPicker accounts={accounts} selectedId={accountId} onSelect={setAccountId}/><Action title={saving ? "Saving…" : "Check and save"} disabled={saving} onPress={save} icon={<Check size={18} color={colors.onPrimary}/>}/></Card>
    {recent.length ? <Card><Text style={styles.sectionHeading}>Recent receipt expenses</Text>{recent.map((item) => <View key={item.id} style={styles.rowBetween}><Text style={styles.cardTitle}>{item.name}</Text><Text style={[styles.billAmount, { color: transactionAmountColor(item.type) }]}>{item.type === "expense" ? "−" : item.type === "transfer" ? "↔ " : "+"}{money(item.amount)}</Text></View>)}</Card> : null}
  </Screen>;
}
