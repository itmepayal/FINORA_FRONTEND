import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SairaText as Text } from "../../../components/SairaText";
import { Action, Chip, FormInput } from "../../../components/ui";
import type { Budget, BudgetPeriod } from "../../../store/transactions";
import { spacing } from "../../../theme";
import { budgetPlannerStyles as styles } from "../styles/budgetPlannerStyles";

const DEFAULT_CATEGORIES = [
  "Food",
  "Shopping",
  "Transport",
  "Others",
  "Bills",
  "Health",
  "Travel",
  "Study",
];

export type BudgetCategoryOption = {
  id: string | null;
  name: string;
};

type Props = {
  visible: boolean;
  editing: Budget | null;
  isAuthenticated?: boolean;
  categories?: BudgetCategoryOption[];
  budgetName?: string;
  category: string;
  limit: string;
  alertThreshold?: string;
  period: BudgetPeriod;
  periods: { label: string; value: BudgetPeriod }[];
  hideBalance: boolean;
  submitting?: boolean;
  onChangeBudgetName?: (value: string) => void;
  onChangeCategory: (value: string) => void;
  onChangeLimit: (value: string) => void;
  onChangeAlertThreshold?: (value: string) => void;
  onChangePeriod: (value: BudgetPeriod) => void;
  onSave: () => void;
  onDismiss: () => void;
};

export function BudgetEditorModal({
  visible,
  editing,
  isAuthenticated = false,
  categories,
  budgetName = "",
  category,
  limit,
  alertThreshold = "80",
  period,
  periods,
  hideBalance,
  submitting = false,
  onChangeBudgetName,
  onChangeCategory,
  onChangeLimit,
  onChangeAlertThreshold,
  onChangePeriod,
  onSave,
  onDismiss,
}: Props) {
  const insets = useSafeAreaInsets();
  const categoryOptions: BudgetCategoryOption[] =
    categories && categories.length > 0
      ? categories
      : DEFAULT_CATEGORIES.map((name) => ({ id: name, name }));

  return (
    <Modal transparent visible={visible} animationType="slide" onRequestClose={onDismiss}>
      <View style={styles.modalBackdrop}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss keyboard or close budget editor"
          accessibilityHint="Closes the keyboard first when it is open"
          style={StyleSheet.absoluteFill}
          onPress={onDismiss}
        />
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.sheetKeyboard}>
          <ScrollView
            style={styles.sheet}
            contentContainerStyle={[styles.sheetContent, { paddingBottom: Math.max(spacing.xl, insets.bottom) }]}
            keyboardShouldPersistTaps="handled"
            scrollsChildToFocus={Platform.OS === "android"}
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.sectionTitle}>{editing ? "Edit budget" : "New budget"}</Text>
            {isAuthenticated && onChangeBudgetName ? (
              <FormInput
                label="Budget name (optional)"
                value={budgetName}
                onChangeText={onChangeBudgetName}
                placeholder="Monthly Groceries"
                maxLength={80}
              />
            ) : null}
            <Text style={styles.fieldLabel}>Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
              {categoryOptions.map((item) => (
                <Chip
                  key={item.id ?? "overall"}
                  text={item.name}
                  active={category === item.name}
                  onPress={() => onChangeCategory(item.name)}
                />
              ))}
            </ScrollView>
            <FormInput
              label="Budget limit (₹)"
              value={limit}
              onChangeText={(value) => {
                if (/^\d{0,9}(\.\d{0,2})?$/.test(value)) onChangeLimit(value);
              }}
              keyboardType="decimal-pad"
              secureTextEntry={hideBalance}
              placeholder="18000"
            />
            {isAuthenticated && onChangeAlertThreshold ? (
              <FormInput
                label="Alert threshold (%)"
                value={alertThreshold}
                onChangeText={(value) => {
                  if (/^\d{0,3}$/.test(value)) onChangeAlertThreshold(value);
                }}
                keyboardType="number-pad"
                placeholder="80"
              />
            ) : null}
            <View style={styles.periods}>
              {periods.map((item) => (
                <Chip key={item.value} text={item.label} active={period === item.value} onPress={() => onChangePeriod(item.value)} />
              ))}
            </View>
            <Action
              title={editing ? "Save changes" : "Create budget"}
              loading={submitting}
              disabled={submitting}
              onPress={onSave}
            />
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
