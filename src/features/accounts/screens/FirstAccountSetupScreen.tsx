import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Landmark, RefreshCw, ShieldAlert } from "lucide-react-native";
import { LinearGradient } from "expo-linear-gradient";
import { FinoraLogo } from "../../../components/FinoraBrand";
import { SairaText as Text } from "../../../components/SairaText";
import { useFeedback } from "../../../components/FeedbackProvider";
import {
  Action,
  Card,
  Chip,
  FormInput,
  Screen,
} from "../../../components/ui";
import { Sheet } from "../../../components/shared/FeatureScreenShared";
import { useAccountsStore } from "../../../store/accounts/accounts.store";
import type { BackendAccount } from "../../../services/accounts/accounts.types";
import { colors, fontFamily, gradients, radius, spacing, typography } from "../../../theme";

const ACCOUNT_TYPE_OPTIONS: {
  kind: BackendAccount["kind"];
  label: string;
  icon: string;
}[] = [
  { kind: "savings", label: "Bank Account", icon: "landmark" },
  { kind: "cash", label: "Cash Account", icon: "banknote" },
  { kind: "wallet", label: "Digital Wallet", icon: "wallet" },
];

export function FirstAccountSkeleton() {
  return (
    <Screen scroll={false}>
      <View style={s.centeredScreen}>
        <View style={s.container}>
          <View style={s.brandRow}>
            <FinoraLogo markSize={28} wordmark={false} delay={0} />
            <Text style={s.brandText}>finora</Text>
          </View>
          <View style={s.skeletonHero}>
            <View style={s.skeletonIcon} />
            <View style={[s.skeletonLine, { width: "65%", height: 16 }]} />
            <View style={[s.skeletonLine, { width: "80%", height: 26 }]} />
            <View style={[s.skeletonLine, { width: "92%", height: 14 }]} />
            <View style={[s.skeletonLine, { width: "75%", height: 14 }]} />
          </View>
          <View style={s.skeletonButton} />
        </View>
      </View>
    </Screen>
  );
}

export function FirstAccountErrorState({
  error,
  onRetry,
}: {
  error: string;
  onRetry: () => void;
}) {
  return (
    <Screen scroll={false}>
      <View style={s.centeredScreen}>
        <View style={s.container}>
          <View style={s.brandRow}>
            <FinoraLogo markSize={28} wordmark={false} delay={0} />
            <Text style={s.brandText}>finora</Text>
          </View>
          <Card style={s.errorCard}>
            <View style={s.errorIconWrap}>
              <ShieldAlert size={28} color={colors.expense} />
            </View>
            <Text style={s.title}>Unable to verify accounts</Text>
            <Text style={s.subtitle}>{error}</Text>
            <Action
              title="Retry"
              icon={<RefreshCw size={16} color={colors.onPrimary} />}
              onPress={onRetry}
            />
          </Card>
        </View>
      </View>
    </Screen>
  );
}

export function FirstAccountSetupScreen() {
  const { showMessage, toast } = useFeedback();
  const createAccount = useAccountsStore((state) => state.createAccount);
  const fetchAccounts = useAccountsStore((state) => state.fetchAccounts);
  const isCreating = useAccountsStore((state) => state.isCreating);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<BackendAccount["kind"]>("savings");
  const [openingBalance, setOpeningBalance] = useState("0");
  const [description, setDescription] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const handleCreate = async () => {
    if (isCreating) return;
    setFormError(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError("Please enter an account name.");
      return;
    }

    const trimmedBalance = openingBalance.trim();
    if (trimmedBalance.length > 0) {
      if (trimmedBalance.startsWith("-")) {
        setFormError("Opening balance cannot be negative.");
        return;
      }
      if (!/^\d+(\.\d+)?$/.test(trimmedBalance)) {
        setFormError("Please enter a valid opening balance.");
        return;
      }
      if (!/^\d+(\.\d{1,2})?$/.test(trimmedBalance)) {
        setFormError("Enter an amount with up to 2 decimal places.");
        return;
      }
    }
    const parsedBalance =
      trimmedBalance.length > 0 ? Number(trimmedBalance) : 0;
    if (!Number.isFinite(parsedBalance) || parsedBalance < 0) {
      setFormError("Opening balance must be 0 or greater.");
      return;
    }

    const selectedType =
      ACCOUNT_TYPE_OPTIONS.find((opt) => opt.kind === kind) ??
      ACCOUNT_TYPE_OPTIONS[0];

    try {
      await createAccount({
        name: trimmedName,
        kind,
        openingBalance: parsedBalance,
        currency: "INR",
        isPrimary: true,
        icon: selectedType.icon,
      });

      const verified = await fetchAccounts();
      if (!verified || verified.length === 0) {
        setFormError(
          "Account was submitted, but could not be verified yet. Please retry.",
        );
        return;
      }

      setSheetOpen(false);
      toast.success("Your first account is ready!");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Could not create account.";
      setFormError(msg);
      showMessage({
        title: "Couldn’t create account",
        message: msg,
        variant: "error",
      });
    }
  };

  return (
    <Screen scroll={false}>
      <View style={s.centeredScreen}>
        <View style={s.container}>
          <View style={s.brandRow}>
            <FinoraLogo markSize={30} wordmark={false} delay={0} />
            <Text style={s.brandText}>finora</Text>
          </View>

          <Card gradient={gradients.balanceCard} style={s.heroCard}>
            <LinearGradient
              colors={gradients.primary}
              style={s.illustrationBadge}
            >
              <Landmark size={34} color={colors.onPrimary} />
            </LinearGradient>

            <Text style={s.welcomeHeading}>
              Welcome! Let&apos;s set up your finances.
            </Text>
            <Text style={s.title}>Add Your First Account</Text>
            <Text style={s.subtitle}>
              Start by adding your bank account, wallet, or cash balance to manage
              your money in one place.
            </Text>
          </Card>

          <View style={s.ctaGroup}>
            <Action
              title="Add Account"
              onPress={() => {
                setFormError(null);
                setSheetOpen(true);
              }}
            />
            <Text style={s.helperNote}>It only takes a minute to get started.</Text>
          </View>
        </View>
      </View>

      <Sheet
        visible={sheetOpen}
        title="Add Account"
        onClose={() => {
          if (!isCreating) setSheetOpen(false);
        }}
      >
        <Text style={s.fieldLabel}>Account Type</Text>
        <View style={s.typeRow}>
          {ACCOUNT_TYPE_OPTIONS.map((opt) => (
            <Chip
              key={opt.kind}
              text={opt.label}
              active={kind === opt.kind}
              onPress={() => setKind(opt.kind)}
            />
          ))}
        </View>

        <FormInput
          label="Account Name"
          required
          value={name}
          onChangeText={(v) => {
            setName(v);
            if (formError) setFormError(null);
          }}
          placeholder={
            kind === "savings"
              ? "e.g., HDFC Savings"
              : kind === "cash"
                ? "e.g., Cash in Hand"
                : "e.g., UPI Wallet"
          }
          editable={!isCreating}
        />

        <FormInput
          label="Opening Balance (INR)"
          description="Enter the amount currently available in this account."
          value={openingBalance}
          onChangeText={(v) => {
            setOpeningBalance(v);
            if (formError) setFormError(null);
          }}
          keyboardType="decimal-pad"
          placeholder="0"
          editable={!isCreating}
        />

        <FormInput
          label="Currency"
          value="INR (₹)"
          editable={false}
        />

        <FormInput
          label="Description (optional)"
          value={description}
          onChangeText={setDescription}
          placeholder="e.g., Primary salary account"
          editable={!isCreating}
        />

        {formError ? <Text style={s.errorText}>{formError}</Text> : null}

        <Action
          title={isCreating ? "Creating account..." : "Save & Continue"}
          loading={isCreating}
          disabled={isCreating}
          onPress={() => void handleCreate()}
        />
      </Sheet>
    </Screen>
  );
}

const s = StyleSheet.create({
  centeredScreen: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.background,
  },
  container: {
    gap: spacing.xl,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  brandText: {
    color: colors.text,
    fontFamily: fontFamily.bold,
    fontSize: 22,
    letterSpacing: -0.4,
  },
  heroCard: {
    padding: spacing.xl,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.onboarding.border,
    alignItems: "center",
    gap: spacing.sm,
  },
  illustrationBadge: {
    width: 68,
    height: 68,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
  },
  welcomeHeading: {
    color: colors.primary,
    ...typography.bodyMedium,
    textAlign: "center",
  },
  title: {
    color: colors.text,
    fontFamily: fontFamily.bold,
    fontSize: 24,
    lineHeight: 30,
    textAlign: "center",
  },
  subtitle: {
    color: colors.textSecondary,
    ...typography.body,
    textAlign: "center",
  },
  ctaGroup: {
    gap: spacing.sm,
  },
  helperNote: {
    color: colors.textMuted,
    ...typography.caption,
    textAlign: "center",
  },
  fieldLabel: {
    color: colors.textSecondary,
    ...typography.caption,
  },
  typeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  errorText: {
    color: colors.expense,
    ...typography.caption,
  },
  errorCard: {
    padding: spacing.xl,
    alignItems: "center",
    gap: spacing.md,
  },
  errorIconWrap: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    backgroundColor: colors.cardElevated,
    alignItems: "center",
    justifyContent: "center",
  },
  skeletonHero: {
    padding: spacing.xl,
    borderRadius: radius.card,
    backgroundColor: colors.cardNeutral,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    alignItems: "center",
    gap: spacing.sm,
  },
  skeletonIcon: {
    width: 68,
    height: 68,
    borderRadius: radius.pill,
    backgroundColor: colors.cardElevated,
    marginBottom: spacing.xs,
  },
  skeletonLine: {
    borderRadius: radius.sm,
    backgroundColor: colors.cardElevated,
  },
  skeletonButton: {
    height: 52,
    borderRadius: radius.button,
    backgroundColor: colors.cardNeutral,
  },
});
