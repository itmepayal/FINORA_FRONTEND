import { View } from "react-native";
import { Car, Receipt, Utensils } from "lucide-react-native";
import Svg, { Circle } from "react-native-svg";
import { SairaText } from "../../../components/SairaText";
import { colors } from "../../../theme";
import { onboardingStyles as styles } from "../styles/onboarding.styles";
import type { OnboardingArtKind } from "../types/onboarding.types";

const c = colors.onboarding;

const MONTH_BARS = [0.38, 0.56, 0.48, 0.84, 0.72, 1];

const EXPENSES = [
  { name: "Food", amount: "₹1,240", Icon: Utensils },
  { name: "Transport", amount: "₹480", Icon: Car },
  { name: "Bills", amount: "₹2,150", Icon: Receipt },
];

function AnalyticsArt({ size }: { size: number }) {
  const cardW = size * 0.74;
  const cardH = size * 0.66;
  const barMax = cardH * 0.36;
  return (
    <View
      style={[
        styles.card,
        { width: cardW, height: cardH, padding: 12, gap: 6 },
      ]}
    >
      <View style={styles.cardRow}>
        <SairaText style={styles.cardLabel}>This month</SairaText>
        <View style={styles.deltaChip}>
          <SairaText style={styles.deltaText}>-8%</SairaText>
        </View>
      </View>
      <SairaText style={styles.cardAmount}>₹42,380</SairaText>
      <View style={styles.bars}>
        {MONTH_BARS.map((ratio, i) => {
          const last = i === MONTH_BARS.length - 1;
          return (
            <View
              key={i}
              style={[
                styles.bar,
                {
                  height: Math.round(barMax * ratio),
                  backgroundColor: last ? c.primary : c.muted,
                  opacity: last ? 1 : 0.35,
                },
              ]}
            />
          );
        })}
      </View>
    </View>
  );
}

function ExpenseArt({ size }: { size: number }) {
  return (
    <View style={[styles.card, { width: size * 0.74, padding: 12, gap: 10 }]}>
      {EXPENSES.map(({ name, amount, Icon }) => (
        <View key={name} style={styles.receiptRow}>
          <View style={styles.receiptIcon}>
            <Icon size={12} color={c.primary} strokeWidth={2.2} />
          </View>
          <SairaText style={styles.receiptName}>{name}</SairaText>
          <SairaText style={styles.receiptValue}>{amount}</SairaText>
        </View>
      ))}
      <View style={styles.divider} />
      <View style={styles.cardRow}>
        <SairaText style={styles.cardLabel}>Total</SairaText>
        <SairaText style={[styles.receiptValue, { color: c.primary }]}>
          ₹3,870
        </SairaText>
      </View>
    </View>
  );
}

function GoalArt({ size }: { size: number }) {
  const box = size * 0.5;
  const stroke = 9;
  const r = (box - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const progress = 0.72;
  return (
    <View style={{ alignItems: "center" }}>
      <View
        style={{
          width: box,
          height: box,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Svg width={box} height={box}>
          <Circle
            cx={box / 2}
            cy={box / 2}
            r={r}
            stroke={c.border}
            strokeWidth={stroke}
            fill="none"
          />
          <Circle
            cx={box / 2}
            cy={box / 2}
            r={r}
            stroke={c.primary}
            strokeWidth={stroke}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${circ * progress} ${circ}`}
            rotation={-90}
            origin={`${box / 2}, ${box / 2}`}
          />
        </Svg>
        <View style={styles.ringCenter}>
          <SairaText style={styles.ringValue}>72%</SairaText>
        </View>
      </View>
      <SairaText style={styles.ringLabel}>Emergency fund</SairaText>
    </View>
  );
}

export function OnboardingIllustration({
  kind,
  size,
}: {
  kind: OnboardingArtKind;
  size: number;
}) {
  if (kind === "analytics") return <AnalyticsArt size={size} />;
  if (kind === "expense") return <ExpenseArt size={size} />;
  return <GoalArt size={size} />;
}
