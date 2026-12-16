import { useEffect, useRef, useState } from "react";
import { Animated, Easing, Pressable, StyleSheet, View } from "react-native";
import {
  Check,
  ChevronRight,
  Eye,
  EyeOff,
  Pencil,
  ShieldCheck,
  Star,
  Trash2,
} from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Card } from "../../../components/ui/index";
import { useFeedback } from "../../../components/FeedbackProvider";
import {
  AccountKindIcon,
  styles,
} from "../../../components/shared/FeatureScreenShared";
import type { FinanceAccount } from "../../../store/transactions";
import { colors, radius, sizes, spacing, typography } from "../../../theme";

type Props = {
  account: FinanceAccount;
  transactionCount: number;
  formattedBalance: string;
  verificationStatus?: "unverified" | "pending" | "verified" | "failed";
  onPressDetails: () => void;
  onSetPrimary: () => void;
  onEdit: () => void;
  onVerify?: () => void;
  onRemove: () => void;
};

export function AccountCard({
  account,
  transactionCount,
  formattedBalance,
  verificationStatus,
  onPressDetails,
  onSetPrimary,
  onEdit,
  onVerify,
  onRemove,
}: Props) {
  const { showMessage, showConfirm } = useFeedback();
  const [hidden, setHidden] = useState(false);

  const enter = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(enter, {
      toValue: 1,
      duration: 360,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [enter]);

  const pressIn = () =>
    Animated.spring(scale, {
      toValue: 0.98,
      speed: 40,
      bounciness: 0,
      useNativeDriver: true,
    }).start();

  const pressOut = () =>
    Animated.spring(scale, {
      toValue: 1,
      speed: 30,
      bounciness: 6,
      useNativeDriver: true,
    }).start();

  const kindLabel =
    account.kind === "savings"
      ? "Bank account"
      : account.kind === "wallet"
        ? "Wallet"
        : "Cash in hand";

  const showVerify = Boolean(
    onVerify && account.kind === "savings" && verificationStatus !== "verified",
  );
  // 4 buttons ho to 2x2 grid, warna ek hi line
  const half = showVerify && !account.primary;

  const handleDelete = () => {
    if (account.balance !== 0) {
      showMessage({
        title: "Account has a balance",
        message:
          "Transfer or update its balance to zero before deleting this account.",
        variant: "warning",
      });
      return;
    }
    showConfirm({
      title: "Delete account?",
      message:
        "This removes the account. Transaction history will remain unchanged.",
      confirmText: "Delete account",
      destructive: true,
      variant: "error",
      onConfirm: onRemove,
    });
  };

  return (
    <Animated.View
      style={{
        opacity: enter,
        transform: [
          {
            translateY: enter.interpolate({
              inputRange: [0, 1],
              outputRange: [14, 0],
            }),
          },
          { scale },
        ],
      }}
    >
      <Card>
        {/* Header: icon + full name + chevron */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${account.name} details`}
          onPress={onPressDetails}
          onPressIn={pressIn}
          onPressOut={pressOut}
          style={s.headerRow}
        >
          <View style={[s.iconWrap, account.primary && s.iconWrapPrimary]}>
            <AccountKindIcon kind={account.kind} />
          </View>

          <View style={s.meta}>
            {/* Naam ko poori width milti hai, badge neeche alag line me */}
            <Text style={styles.cardTitle} numberOfLines={1}>
              {account.name}
            </Text>
            <View style={s.subRow}>
              {account.primary ? (
                <View style={s.primaryBadge}>
                  <Star
                    size={10}
                    color={colors.primary}
                    fill={colors.primary}
                  />
                  <Text style={s.primaryBadgeText}>Primary</Text>
                </View>
              ) : null}
              {verificationStatus === "verified" ? (
                <View style={s.primaryBadge}>
                  <ShieldCheck size={10} color={colors.primary} />
                  <Text style={s.primaryBadgeText}>Verified</Text>
                </View>
              ) : null}
              <Text style={[styles.muted, s.kindText]} numberOfLines={1}>
                {kindLabel} · INR
              </Text>
            </View>
          </View>

          <ChevronRight size={18} color={colors.textSecondary} />
        </Pressable>

        {/* Balance block */}
        <View
          style={[s.balanceBlock, account.primary && s.balanceBlockPrimary]}
        >
          <View style={s.balanceInfo}>
            <Text style={styles.caption}>Available balance</Text>
            <Text
              style={[s.balance, account.balance < 0 && s.dangerText]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {hidden ? "₹ ••••••" : formattedBalance}
            </Text>
            <View style={s.countPill}>
              <Text style={s.countText}>
                {transactionCount}{" "}
                {transactionCount === 1 ? "activity" : "activities"}
              </Text>
            </View>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? "Show balance" : "Hide balance"}
            hitSlop={10}
            onPress={() => setHidden((v) => !v)}
            style={s.eyeBtn}
          >
            {hidden ? (
              <EyeOff size={18} color={colors.textSecondary} />
            ) : (
              <Eye size={18} color={colors.textSecondary} />
            )}
          </Pressable>
        </View>

        {/* Actions: equal width, same height */}
        <View style={s.actionRow}>
          {!account.primary ? (
            <ActionButton
              half={half}
              label="Set primary"
              accessibilityLabel={`Set ${account.name} as primary`}
              onPress={onSetPrimary}
              icon={<Check size={16} color={colors.primary} />}
              tone="primary"
            />
          ) : null}
          <ActionButton
            half={half}
            label="Edit"
            accessibilityLabel={`Edit ${account.name}`}
            onPress={onEdit}
            icon={<Pencil size={16} color={colors.textSecondary} />}
            tone="neutral"
          />
          {showVerify && onVerify ? (
            <ActionButton
              half={half}
              label="Verify"
              accessibilityLabel={`Verify ${account.name}`}
              onPress={onVerify}
              icon={<ShieldCheck size={16} color={colors.primary} />}
              tone="primary"
            />
          ) : null}
          <ActionButton
            half={half}
            label="Delete"
            accessibilityLabel={`Delete ${account.name}`}
            onPress={handleDelete}
            icon={<Trash2 size={16} color={colors.expense} />}
            tone="danger"
          />
        </View>
      </Card>
    </Animated.View>
  );
}

type ActionProps = {
  label: string;
  accessibilityLabel: string;
  icon: React.ReactNode;
  onPress: () => void;
  tone: "primary" | "neutral" | "danger";
  half: boolean;
};

function ActionButton({
  label,
  accessibilityLabel,
  icon,
  onPress,
  tone,
  half,
}: ActionProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [
        s.actionBtn,
        half && s.actionHalf,
        tone === "primary" && s.actionPrimary,
        tone === "danger" && s.actionDanger,
        pressed && s.pressed,
      ]}
    >
      {icon}
      <Text
        style={[
          styles.inlineActionText,
          tone === "primary" && s.primaryText,
          tone === "danger" && s.dangerText,
        ]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {label}
      </Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: sizes.touchTarget,
  },
  iconWrap: {
    width: 46,
    height: 46,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  iconWrapPrimary: { borderColor: colors.primary },
  meta: { flex: 1, minWidth: 0, gap: spacing.xxs },
  subRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: spacing.xs,
  },
  kindText: { flexShrink: 1 },
  primaryBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xxs,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
  },
  primaryBadgeText: { color: colors.primary, ...typography.small },

  balanceBlock: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: spacing.sm,
    padding: spacing.sm,
    borderRadius: 16,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: spacing.sm,
  },
  balanceBlockPrimary: { borderColor: colors.primary },
  balanceInfo: { flex: 1, minWidth: 0, gap: spacing.xxs },
  balance: { color: colors.text, ...typography.numeric },
  countPill: {
    alignSelf: "flex-start",
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  countText: { color: colors.textSecondary, ...typography.small },
  eyeBtn: {
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    alignItems: "center",
    justifyContent: "center",
  },

  actionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  actionBtn: {
    // 4 buttons ho to 2x2 grid, warna ek line
    flexGrow: 1,
    flexBasis: "28%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    minHeight: sizes.touchTarget,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  actionHalf: { flexBasis: "45%" },
  actionPrimary: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  actionDanger: { borderColor: colors.expense },
  primaryText: { color: colors.primary },
  dangerText: { color: colors.expense },
  pressed: { opacity: 0.75 },
});
