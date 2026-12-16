import { useState } from "react";
import { Animated, Pressable, View } from "react-native";
import { router } from "expo-router";
import { SairaText as Text } from "../../../components/SairaText";
import { CategoryIcon } from "../../../components/ui/CategoryIcon";
import { styles as shared } from "../../../components/shared/FeatureScreenShared";
import { useReducedMotion } from "../../../hooks/useReducedMotion";
import { transactionType, type Transaction } from "../../../store/transactions";
import { colors } from "../../../theme";
import { transactionAmountColor } from "../../../utils/transaction-presentation";
import { styles } from "../activityStyles";
import { timeLabel } from "../activityUtils";

export function ActivityTransactionRow({
  item,
  last,
  amountText,
}: {
  item: Transaction;
  last: boolean;
  amountText: (amount: number) => string;
}) {
  const type = transactionType(item);
  const prefix = type === "income" ? "+" : type === "expense" ? "−" : "↔ ";
  const amountColor = transactionAmountColor(type);
  const iconBackground =
    type === "income" ? colors.primarySoft : type === "expense" ? colors.expenseCard : colors.cardElevated;
  const [press] = useState(() => new Animated.Value(1));
  const reducedMotion = useReducedMotion();
  const subtitle = [item.category, item.paymentMethod ?? item.account].filter(Boolean).join(" · ");

  const springPress = (toValue: number) => {
    if (reducedMotion) {
      press.setValue(toValue);
      return;
    }
    Animated.spring(press, { toValue, friction: 7, tension: 200, useNativeDriver: true }).start();
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.name}, ${prefix}${amountText(item.amount)}`}
      onPress={() => router.push({ pathname: "/screens/transaction/[id]", params: { id: item.id } })}
      onPressIn={() => springPress(0.98)}
      onPressOut={() => springPress(1)}
    >
      <Animated.View style={[styles.row, !last && styles.rowDivider, { transform: [{ scale: press }] }]}>
        <View style={[styles.rowIcon, { backgroundColor: iconBackground }]}>
          <CategoryIcon category={item.category} color={amountColor} />
        </View>
        <View style={styles.flex}>
          <Text numberOfLines={1} style={shared.cardTitle}>{item.name}</Text>
          <Text numberOfLines={1} style={shared.caption}>{subtitle}</Text>
        </View>
        <View style={styles.rowRight}>
          <Text numberOfLines={1} style={[shared.billAmount, { color: amountColor }]}>
            {`${prefix}${amountText(item.amount)}`}
          </Text>
          <Text numberOfLines={1} style={shared.caption}>{timeLabel(item.date)}</Text>
        </View>
      </Animated.View>
    </Pressable>
  );
}
