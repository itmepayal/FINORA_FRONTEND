import { useRef, useState, type ComponentRef } from "react";
import { Pressable, TextInput, View } from "react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Card } from "../../../components/ui";
import { CategoryIcon } from "../../../components/ui/CategoryIcon";
import type { TransactionType } from "../../../store/transactions";
import { formatIndianAmount, styles } from "../addTransactionParts";
import { ADD_TRANSACTION_CATEGORIES } from "../utils/addTransactionHelpers";

type Props = {
  type: TransactionType;
  amount: string;
  hideBalance: boolean;
  category: string;
  categoryNames?: string[];
  onChangeAmount: (next: string) => void;
  onSelectCategory: (next: string) => void;
};

export function AddTransactionAmountAndCategory({
  type,
  amount,
  hideBalance,
  category,
  categoryNames,
  onChangeAmount,
  onSelectCategory,
}: Props) {
  const amountInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [amountFocused, setAmountFocused] = useState(false);

  const formattedAmount = formatIndianAmount(amount);
  const amountFontSize = Math.max(30, 48 - Math.max(0, formattedAmount.length - 7) * 2.5);
  const amountInputWidth = Math.max(26, formattedAmount.length * amountFontSize * 0.57 + 8);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Amount in rupees"
        onPress={() => amountInputRef.current?.focus()}
      >
        <Card style={[styles.amountCard, amountFocused && styles.amountCardFocused]}>
          <Text style={styles.amountLabel}>Amount</Text>
          <View style={styles.amountRow}>
            <Text style={[styles.rupee, { lineHeight: 42 }]}>₹</Text>
            <TextInput
              ref={amountInputRef}
              value={formattedAmount}
              onChangeText={(value) => {
                const ungrouped = value.replace(/,/g, "");
                if (/^\d{0,9}(?:\.\d{0,2})?$/.test(ungrouped)) onChangeAmount(ungrouped);
              }}
              onFocus={() => setAmountFocused(true)}
              onBlur={() => setAmountFocused(false)}
              keyboardType="decimal-pad"
              secureTextEntry={hideBalance}
              placeholder="0"
              accessibilityLabel="Amount in rupees"
              style={[
                styles.amountInput,
                {
                  width: amountInputWidth,
                  fontSize: amountFontSize,
                  lineHeight: Math.max(60, amountFontSize * 1.25),
                  includeFontPadding: false,
                },
              ]}
            />
          </View>
        </Card>
      </Pressable>
      {type === "expense" || type === "income" ? (
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Category</Text>
          <View style={styles.categoryGrid}>
            {(categoryNames && categoryNames.length > 0
              ? categoryNames
              : ADD_TRANSACTION_CATEGORIES.map((item) => item.name)
            ).map((catName) => (
              <Pressable
                key={catName}
                accessibilityRole="button"
                accessibilityState={{ selected: category === catName }}
                onPress={() => onSelectCategory(catName)}
                style={[styles.category, category === catName && styles.categorySelected]}
              >
                <CategoryIcon category={catName} size={18} />
                <Text
                  numberOfLines={1}
                  style={[styles.categoryName, category === catName && styles.categoryNameSelected]}
                >
                  {catName}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
    </>
  );
}
