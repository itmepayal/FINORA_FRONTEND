import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SairaText as Text } from "../../../components/SairaText";
import { Action, Chip, FormInput } from "../../../components/ui";
import type { Budget, BudgetPeriod } from "../../../store/transactions";
import type { BudgetScopeType } from "../../../services/budgets/budgets.types";
import { colors, spacing, typography } from "../../../theme";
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
  id: string;
  name: string;
};

type Props = {
  visible: boolean;
  editing: Budget | null;
  isAuthenticated?: boolean;
  categories?: BudgetCategoryOption[];
  budgetName?: string;
  scopeType: BudgetScopeType | null;
  selectedCategoryIds: string[];
  category: string;
  limit: string;
  alertThreshold?: string;
  period: BudgetPeriod;
  periods: { label: string; value: BudgetPeriod }[];
  hideBalance: boolean;
  submitting?: boolean;
  onChangeBudgetName?: (value: string) => void;
  onChangeScopeType: (value: BudgetScopeType) => void;
  onToggleCategoryId: (id: string, name: string) => void;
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
  scopeType,
  selectedCategoryIds,
  category,
  limit,
  alertThreshold = "80",
  period,
  periods,
  hideBalance,
  submitting = false,
  onChangeBudgetName,
  onChangeScopeType,
  onToggleCategoryId,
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

  const hasValidScope =
    scopeType === "all" ||
    (scopeType === "categories" &&
      (isAuthenticated ? selectedCategoryIds.length > 0 : Boolean(category)));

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

            <Text style={styles.fieldLabel}>Budget scope</Text>
            <View style={styles.periods}>
              <Chip
                text="Selected categories"
                active={scopeType === "categories"}
                onPress={() => onChangeScopeType("categories")}
              />
              <Chip
                text="All expenses"
                active={scopeType === "all"}
                onPress={() => onChangeScopeType("all")}
              />
            </View>
            {scopeType === null ? (
              <Text style={localStyles.scopeHint}>
                Choose &ldquo;Selected categories&rdquo; or &ldquo;All expenses&rdquo; to continue.
              </Text>
            ) : null}

            {scopeType === "categories" ? (
              <>
                <Text style={styles.fieldLabel}>
                  {isAuthenticated ? "Select one or more categories" : "Category"}
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
                  {categoryOptions.map((item) => {
                    const active = isAuthenticated
                      ? selectedCategoryIds.includes(item.id)
                      : category === item.name;
                    return (
                      <Chip
                        key={item.id}
                        text={item.name}
                        active={active}
                        onPress={() => {
                          if (isAuthenticated) {
                            onToggleCategoryId(item.id, item.name);
                          } else {
                            onChangeCategory(item.name);
                          }
                        }}
                      />
                    );
                  })}
                </ScrollView>
              </>
            ) : null}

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
              disabled={submitting || !hasValidScope}
              onPress={onSave}
            />
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const localStyles = StyleSheet.create({
  scopeHint: {
    color: colors.textMuted,
    ...typography.caption,
  },
});
