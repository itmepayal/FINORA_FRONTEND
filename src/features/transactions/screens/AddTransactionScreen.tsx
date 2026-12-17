import { useEffect, useMemo, useRef, useState } from "react";
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { usePathname } from "expo-router";
import * as Crypto from "expo-crypto";
import * as DocumentPicker from "expo-document-picker";
import { Paperclip, X } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Action, FormInput, Screen } from "../../../components/ui";
import { useFeedback } from "../../../components/FeedbackProvider";
import { IconButton } from "../../../components/shared/ModalPrimitives";
import { useTransactions, type TransactionType } from "../../../store/transactions";
import { useTransactionStore } from "../../../store/transaction/transaction.store";
import { useAttachmentStore } from "../../../store/attachments/attachments.store";
import { validateReceiptAsset } from "../../../services/attachments/attachments.api";
import type { ReceiptUploadAsset } from "../../../services/attachments/attachments.types";
import { useCategoriesStore } from "../../../store/categories/categories.store";
import { resolveOrCreateCategoryId } from "../../../services/transaction/transaction.service";
import { getAuthSession } from "../../auth/services/authSession.service";
import { colors } from "../../../theme";
import { safeBack } from "../../../utils/navigation";
import { styles } from "../addTransactionParts";
import { AddTransactionAmountAndCategory } from "../components/AddTransactionAmountCard";
import { AddTransactionOptionsCard } from "../components/AddTransactionOptionsCard";
import { AddTransactionPickerSheet } from "../components/AddTransactionPickerSheet";
import {
  ADD_INCOME_CATEGORIES,
  ADD_TRANSACTION_CATEGORIES,
  PAYMENT_METHODS,
  formatTransactionDateLabel,
  validateTransactionInput,
  type AddTransactionPicker,
} from "../utils/addTransactionHelpers";

export function AddTransactionScreen() {
  const pathname = usePathname();
  const localAccountRecords = useTransactions((state) => state.accounts);
  const hideBalance = useTransactions((state) => state.preferences.hideBalance);
  const addLocal = useTransactions((state) => state.add);
  const backendAccounts = useTransactionStore((state) => state.accounts);
  const backendCategories = useCategoriesStore((state) => state.categories);
  const fetchCategories = useCategoriesStore((state) => state.fetchCategories);
  const txStoreCategories = useTransactionStore((state) => state.categories);
  const syncReferenceData = useTransactionStore((state) => state.syncReferenceData);
  const createTransactionApi = useTransactionStore((state) => state.createTransaction);
  const addCategoryToCache = useTransactionStore((state) => state.addCategoryToCache);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const { showMessage, toast } = useFeedback();

  useEffect(() => {
    let active = true;
    void (async () => {
      const session = await getAuthSession();
      if (!active) return;
      const authed = session.status === "authenticated";
      setIsAuthenticated(authed);
      if (authed) {
        await Promise.all([
          syncReferenceData().catch(() => undefined),
          fetchCategories().catch(() => undefined),
        ]);
      }
    })();
    return () => {
      active = false;
    };
  }, [fetchCategories, syncReferenceData]);

  const effectiveBackendCategories = backendCategories.length > 0 ? backendCategories : txStoreCategories;
  const expenseCategoryNames = useMemo(() => {
    const defaults = ADD_TRANSACTION_CATEGORIES.map((c) => c.name);
    if (!isAuthenticated || effectiveBackendCategories.length === 0) return defaults;
    const merged = new Set<string>(defaults);
    effectiveBackendCategories
      .filter((c) => c.kind === "expense" || c.kind === "all")
      .forEach((c) => merged.add(c.name));
    return Array.from(merged);
  }, [effectiveBackendCategories, isAuthenticated]);

  const incomeCategoryNames = useMemo(() => {
    const defaults = ADD_INCOME_CATEGORIES.map((c) => c.name);
    if (!isAuthenticated || effectiveBackendCategories.length === 0) return defaults;
    const merged = new Set<string>();
    effectiveBackendCategories
      .filter((c) => c.kind === "income" || c.kind === "all")
      .forEach((c) => merged.add(c.name));
    defaults.forEach((name) => merged.add(name));
    return Array.from(merged);
  }, [effectiveBackendCategories, isAuthenticated]);

  const accountRecords = useMemo(
    () =>
      isAuthenticated
        ? backendAccounts.map((a) => ({
            id: a._id,
            name: a.name,
            kind: a.kind,
            balance: a.balance,
            primary: a.isPrimary,
            icon: a.icon,
          }))
        : localAccountRecords,
    [backendAccounts, isAuthenticated, localAccountRecords],
  );
  const accounts = useMemo(() => accountRecords.map((item) => item.name), [accountRecords]);
  const [type, setType] = useState<TransactionType>("expense");
  const activeCategoryNames =
    type === "income" ? incomeCategoryNames : expenseCategoryNames;
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Food");
  const [note, setNote] = useState("");
  const [selectedAccount, setSelectedAccount] = useState("");
  const [selectedDestination, setSelectedDestination] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<string>(PAYMENT_METHODS[0]);
  const [transactionDate, setTransactionDate] = useState(new Date());
  const today = new Date();
  const [picker, setPicker] = useState<AddTransactionPicker>(null);
  const [saving, setSaving] = useState(false);
  const [pendingReceipt, setPendingReceipt] = useState<ReceiptUploadAsset | null>(null);
  const savingRef = useRef(false);
  const idempotencyKeyRef = useRef<string>(Crypto.randomUUID());

  const account = accounts.includes(selectedAccount) ? selectedAccount : (accounts[0] ?? "");
  const toAccount =
    accounts.includes(selectedDestination) && selectedDestination !== account
      ? selectedDestination
      : (accounts.find((item) => item !== account) ?? "");

  const dateLabel = formatTransactionDateLabel(transactionDate, today);

  const save = async () => {
    if (savingRef.current) return;
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      showMessage({
        title: "Enter an amount",
        message: "Add a transaction amount greater than zero.",
        variant: "warning",
      });
      return;
    }

    if (!isAuthenticated || accountRecords.length > 0) {
      const validationError = validateTransactionInput({ amount, type, account, toAccount, accountRecords });
      if (validationError) {
        showMessage({ ...validationError, variant: "warning" });
        return;
      }
    }

    savingRef.current = true;
    setSaving(true);
    try {
      const selected = ADD_TRANSACTION_CATEGORIES.find((item) => item.name === category);
      const occurredAt = new Date(
        transactionDate.getFullYear(),
        transactionDate.getMonth(),
        transactionDate.getDate(),
        new Date().getHours(),
        new Date().getMinutes(),
      ).toISOString();

      if (isAuthenticated) {
        const categoryName = type === "transfer" ? "Transfer" : category;
        const resolvedCat = await resolveOrCreateCategoryId(categoryName, type, effectiveBackendCategories);
        if (resolvedCat.created) {
          addCategoryToCache(resolvedCat.created);
          void fetchCategories().catch(() => undefined);
        }
        const fromAcc = accountRecords.find((a) => a.name === account);
        const toAcc = type === "transfer" ? accountRecords.find((a) => a.name === toAccount) : undefined;

        const created = await createTransactionApi({
          accountId: fromAcc?.id ?? null,
          toAccountId: toAcc?.id ?? null,
          categoryId: resolvedCat.categoryId,
          type,
          amount: numericAmount,
          name: note.trim() || (type === "transfer" ? "Account transfer" : (selected?.name ?? category)),
          occurredAt,
          paymentMethod: type === "transfer" ? "Transfer" : paymentMethod,
          note: note.trim() || null,
          idempotencyKey: idempotencyKeyRef.current,
        });
        if (pendingReceipt && created?.id) {
          await useAttachmentStore
            .getState()
            .uploadAttachment(created.id, pendingReceipt)
            .catch(() => undefined);
          setPendingReceipt(null);
        }
      } else {
        addLocal({
          name: note.trim() || (type === "transfer" ? "Account transfer" : (selected?.name ?? category)),
          category: type === "transfer" ? "Transfer" : category,
          date: occurredAt,
          amount: type === "expense" ? -numericAmount : numericAmount,
          type,
          icon: type === "transfer" ? "Transfer" : (selected?.name ?? category),
          note: note.trim() || undefined,
          account,
          toAccount: type === "transfer" ? toAccount : undefined,
          paymentMethod: type === "transfer" ? "Transfer" : paymentMethod,
        });
      }

      setAmount("");
      setNote("");
      idempotencyKeyRef.current = Crypto.randomUUID();
      toast.success(
        type === "expense"
          ? "Expense added to your activity."
          : type === "income"
            ? "Income added to your activity."
            : "Transfer added to your activity.",
      );
      safeBack("/(tabs)");
    } catch (err) {
      showMessage({
        title: "Couldn’t save transaction",
        message: err instanceof Error ? err.message : "Your transaction was not added. Please try again.",
        variant: "error",
      });
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const openPicker = (nextPicker: Exclude<AddTransactionPicker, null>) => {
    Keyboard.dismiss();
    setPicker(nextPicker);
  };
  const closePicker = () => {
    Keyboard.dismiss();
    setPicker(null);
  };

  return (
    <Screen scroll={false}>
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 12 : 0}
      >
        <ScrollView contentContainerStyle={styles.screenContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <IconButton label="Close" onPress={() => safeBack("/(tabs)")}>
              <X size={20} color={colors.text} />
            </IconButton>
            <Text style={styles.title}>
              {pathname === "/screens/quick-add" && type === "expense"
                ? "Quick add"
                : type === "expense"
                  ? "Add expense"
                  : type === "income"
                    ? "Add income"
                    : "Transfer"}
            </Text>
            <View style={styles.headerSpacer} />
          </View>
          <View style={styles.segment}>
            {(["expense", "income", "transfer"] as const).map((value) => (
              <Pressable
                key={value}
                accessibilityRole="tab"
                accessibilityState={{ selected: value === type }}
                onPress={() => {
                  setType(value);
                  if (value === "income" && !incomeCategoryNames.includes(category)) {
                    setCategory(incomeCategoryNames[0] ?? "Salary");
                  } else if (value === "expense" && !expenseCategoryNames.includes(category)) {
                    setCategory(expenseCategoryNames[0] ?? "Food");
                  }
                }}
                style={[styles.segmentItem, type === value && styles.segmentSelected]}
              >
                <Text style={[styles.segmentLabel, type === value && styles.segmentLabelSelected]}>
                  {value[0].toUpperCase() + value.slice(1)}
                </Text>
              </Pressable>
            ))}
          </View>
          <AddTransactionAmountAndCategory
            type={type}
            amount={amount}
            hideBalance={hideBalance}
            category={category}
            categoryNames={activeCategoryNames}
            onChangeAmount={setAmount}
            onSelectCategory={setCategory}
          />
          <FormInput
            label="Note (optional)"
            value={note}
            onChangeText={setNote}
            placeholder={type === "transfer" ? "Add a note" : "What was this for?"}
          />
          <AddTransactionOptionsCard
            type={type}
            account={account}
            toAccount={toAccount}
            paymentMethod={paymentMethod}
            dateLabel={dateLabel}
            onOpenPicker={openPicker}
          />
          {isAuthenticated ? (
            <Action
              title={
                pendingReceipt
                  ? `Receipt: ${pendingReceipt.name || "Selected"} (tap to replace)`
                  : "Attach receipt (optional)"
              }
              secondary
              icon={<Paperclip size={16} color={colors.primary} />}
              onPress={() => {
                void DocumentPicker.getDocumentAsync({
                  type: ["image/jpeg", "image/png", "image/webp"],
                  copyToCacheDirectory: true,
                })
                  .then((picked) => {
                    if (picked.canceled || !picked.assets[0]) return;
                    const asset = picked.assets[0];
                    const candidate: ReceiptUploadAsset = {
                      uri: asset.uri,
                      name: asset.name,
                      mimeType: asset.mimeType,
                      size: asset.size,
                      webFile: asset.file,
                    };
                    validateReceiptAsset(candidate);
                    setPendingReceipt(candidate);
                  })
                  .catch((err) => {
                    showMessage({
                      title: "Invalid receipt",
                      message:
                        err instanceof Error
                          ? err.message
                          : "Could not select receipt.",
                      variant: "warning",
                    });
                  });
              }}
            />
          ) : null}
          <Action
            title={saving ? "Saving…" : type === "expense" ? "Save expense" : type === "income" ? "Save income" : "Save transfer"}
            onPress={save}
            loading={saving}
          />
        </ScrollView>
      </KeyboardAvoidingView>
      <AddTransactionPickerSheet
        picker={picker}
        today={today}
        transactionDate={transactionDate}
        accounts={accounts}
        account={account}
        toAccount={toAccount}
        paymentMethod={paymentMethod}
        onSelectDate={setTransactionDate}
        onSelectAccount={setSelectedAccount}
        onSelectDestination={setSelectedDestination}
        onSelectPayment={setPaymentMethod}
        onClose={closePicker}
      />
    </Screen>
  );
}
