import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, RefreshControl, StyleSheet, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  BadgeCheck,
  Calendar,
  KeyRound,
  LockKeyhole,
  Mail,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  UserRound,
} from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { UserAvatar } from "../../../components/UserAvatar";
import { Action, Card, FormInput, RowLink, Screen, Title } from "../../../components/ui";
import { useFeedback } from "../../../components/FeedbackProvider";
import { useTransactions } from "../../../store/transactions";
import { useTranslation } from "../../../i18n";
import {
  getAuthSession,
  type CachedAuthUser,
} from "../../auth/services/authSession.service";
import {
  deleteMyAccount,
  fetchActiveSessions,
  fetchMyProfile,
  logoutCurrentSession,
  updateMyProfile,
} from "../../../services/userApi.service";
import { ApiClientError } from "../../../services/apiClient";
import { colors, fontFamily, radius, spacing, typography } from "../../../theme";
import { styles as sharedStyles } from "../../../components/shared/ManagementScreenShared";

function formatMemberSince(iso?: string): string {
  if (!iso) return "Unavailable";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Unavailable";
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function AccountScreen() {
  const { showMessage, toast } = useFeedback();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const appLockEnabled = useTransactions((state) => state.preferences.appLock);

  const [user, setUser] = useState<CachedAuthUser | null>(null);
  const [name, setName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [openingBalance, setOpeningBalance] = useState("0");
  const [sessionCount, setSessionCount] = useState<number | null>(null);

  const [nameError, setNameError] = useState<string | undefined>();
  const [balanceError, setBalanceError] = useState<string | undefined>();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [unauthorized, setUnauthorized] = useState(false);

  const applyUser = useCallback((u: CachedAuthUser) => {
    setUser(u);
    setName(u.name ?? "");
    setDisplayName(u.displayName ?? "");
    setOpeningBalance(String(u.openingBalance ?? 0));
  }, []);

  const loadAccount = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setLoadError(null);
      setUnauthorized(false);

      try {
        const session = await getAuthSession();
        if (session.status !== "authenticated") {
          setUnauthorized(true);
          setUser(null);
          return;
        }

        const [profileRes, sessionsRes] = await Promise.all([
          fetchMyProfile(),
          fetchActiveSessions().catch(() => null),
        ]);
        applyUser(profileRes.user);
        if (sessionsRes) {
          setSessionCount(sessionsRes.length);
        }
      } catch (err) {
        if (err instanceof ApiClientError && err.status === 401) {
          setUnauthorized(true);
          setUser(null);
        } else {
          setLoadError(
            err instanceof Error
              ? err.message
              : "Could not load your account details. Check your connection and retry.",
          );
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [applyUser],
  );

  useFocusEffect(
    useCallback(() => {
      void loadAccount(false);
    }, [loadAccount]),
  );

  const handleSave = async () => {
    const trimmedName = name.trim();
    const trimmedDisplay = displayName.trim();
    let hasError = false;

    if (trimmedName.length < 2 || trimmedName.length > 80) {
      setNameError("Full name must be between 2 and 80 characters.");
      hasError = true;
    } else {
      setNameError(undefined);
    }

    const parsedBalance = Number(openingBalance);
    if (!Number.isFinite(parsedBalance)) {
      setBalanceError("Opening balance must be a valid number.");
      hasError = true;
    } else {
      setBalanceError(undefined);
    }

    if (hasError) return;

    setSaving(true);
    try {
      const updated = await updateMyProfile({
        name: trimmedName,
        ...(trimmedDisplay ? { displayName: trimmedDisplay } : {}),
        openingBalance: parsedBalance,
      });
      applyUser(updated.user);
      toast.success("Account details updated");
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        setUnauthorized(true);
        return;
      }
      showMessage({
        title: t("common.error"),
        message: err instanceof Error ? err.message : "Could not update account details.",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logoutCurrentSession();
    } finally {
      router.replace("/auth/login" as never);
    }
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      t("settings.deleteAccountTitle"),
      t("settings.deleteAccountConfirm"),
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("common.delete"),
          style: "destructive",
          onPress: () => {
            void (async () => {
              try {
                await deleteMyAccount();
                toast.info(t("settings.accountDeleted"));
                router.replace("/auth/login" as never);
              } catch (err) {
                showMessage({
                  title: t("common.error"),
                  message: err instanceof Error ? err.message : "Could not delete account.",
                  variant: "warning",
                });
              }
            })();
          },
        },
      ],
    );
  };

  const headerTitle = "Account";

  if (loading && !user) {
    return (
      <Screen>
        <Title title={headerTitle} back fallback="/screens/settings" />
        <Card style={localStyles.stateCard}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={sharedStyles.bodyMedium}>Loading account details…</Text>
          <Text style={sharedStyles.muted}>Fetching your profile from Finora</Text>
        </Card>
      </Screen>
    );
  }

  if (unauthorized) {
    return (
      <Screen>
        <Title title={headerTitle} back fallback="/screens/settings" />
        <Card style={localStyles.stateCard}>
          <View style={localStyles.stateIcon}>
            <ShieldAlert size={24} color={colors.warning} />
          </View>
          <Text style={sharedStyles.bodyMedium}>Session expired or signed out</Text>
          <Text style={[sharedStyles.muted, localStyles.centerText]}>
            Sign in to view and manage your Finora account information.
          </Text>
          <View style={localStyles.stateAction}>
            <Action
              title="Sign in"
              onPress={() => router.replace("/auth/login" as never)}
            />
          </View>
        </Card>
      </Screen>
    );
  }

  if (loadError && !user) {
    return (
      <Screen>
        <Title title={headerTitle} back fallback="/screens/settings" />
        <Card style={localStyles.stateCard}>
          <View style={localStyles.stateIcon}>
            <ShieldAlert size={24} color={colors.expense} />
          </View>
          <Text style={sharedStyles.bodyMedium}>Account data unavailable</Text>
          <Text style={[sharedStyles.muted, localStyles.centerText]}>{loadError}</Text>
          <View style={localStyles.stateAction}>
            <Action title="Retry" onPress={() => void loadAccount(false)} />
          </View>
        </Card>
      </Screen>
    );
  }

  const shownName = user?.displayName || user?.name || "Finora User";

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void loadAccount(true)}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
    >
      <Title title={headerTitle} back fallback="/screens/settings" />

      {loadError ? (
        <Card style={localStyles.bannerError}>
          <Text style={localStyles.bannerErrorText}>{loadError}</Text>
        </Card>
      ) : null}

      <Card style={localStyles.heroCard}>
        <UserAvatar
          uri={user?.avatarUrl}
          name={shownName}
          size={56}
          variant="soft"
        />
        <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
          <Text style={localStyles.heroName} numberOfLines={1}>
            {shownName}
          </Text>
          <Text style={sharedStyles.muted} numberOfLines={1}>
            {user?.email}
          </Text>
          <View style={localStyles.badgesRow}>
            <View
              style={[
                localStyles.badge,
                user?.isEmailVerified ? localStyles.badgePositive : localStyles.badgeMuted,
              ]}
            >
              <BadgeCheck
                size={13}
                color={user?.isEmailVerified ? colors.primary : colors.textSecondary}
              />
              <Text
                style={[
                  localStyles.badgeText,
                  user?.isEmailVerified ? localStyles.badgeTextPositive : localStyles.badgeTextMuted,
                ]}
              >
                {user?.isEmailVerified ? "Verified" : "Unverified"}
              </Text>
            </View>
            <View style={[localStyles.badge, localStyles.badgeMuted]}>
              <ShieldCheck size={13} color={colors.primary} />
              <Text style={localStyles.badgeTextPositive}>
                {user?.isActive === false ? "Inactive" : "Active"}
              </Text>
            </View>
          </View>
        </View>
      </Card>

      <Card style={localStyles.infoCard}>
        <View style={localStyles.sectionHead}>
          <UserRound size={17} color={colors.primary} />
          <Text style={sharedStyles.sectionTitle}>Account information</Text>
        </View>

        <View style={localStyles.metaRow}>
          <Mail size={15} color={colors.textSecondary} />
          <Text style={sharedStyles.muted}>Email</Text>
          <Text style={[sharedStyles.bodyMedium, localStyles.metaValue]} numberOfLines={1}>
            {user?.email || "Unavailable"}
          </Text>
        </View>

        <View style={localStyles.metaRow}>
          <ShieldCheck size={15} color={colors.textSecondary} />
          <Text style={sharedStyles.muted}>Sign-in method</Text>
          <Text style={[sharedStyles.bodyMedium, localStyles.metaValue]}>
            {user?.authProvider === "google" ? "Google Account" : "Email & Password"}
          </Text>
        </View>

        <View style={[localStyles.metaRow, { borderBottomWidth: 0, paddingBottom: 0 }]}>
          <Calendar size={15} color={colors.textSecondary} />
          <Text style={sharedStyles.muted}>Member since</Text>
          <Text style={[sharedStyles.bodyMedium, localStyles.metaValue]}>
            {formatMemberSince(user?.createdAt)}
          </Text>
        </View>
      </Card>

      <Card style={localStyles.formCard}>
        <Text style={sharedStyles.sectionTitle}>Edit account details</Text>

        <FormInput
          label="Full name"
          value={name}
          onChangeText={(v) => {
            setName(v);
            if (nameError) setNameError(undefined);
          }}
          error={nameError}
          editable={!saving}
          placeholder="Your full name"
        />

        <FormInput
          label="Display name"
          value={displayName}
          onChangeText={setDisplayName}
          editable={!saving}
          placeholder="Optional display name"
        />

        <FormInput
          label="Opening balance (INR)"
          value={openingBalance}
          onChangeText={(v) => {
            setOpeningBalance(v);
            if (balanceError) setBalanceError(undefined);
          }}
          error={balanceError}
          keyboardType="numeric"
          editable={!saving}
          placeholder="0"
        />

        <Action
          title={saving ? t("common.loading") : "Save changes"}
          onPress={() => {
            if (!saving) void handleSave();
          }}
        />
      </Card>

      <Card style={localStyles.linksCard}>
        <RowLink
          title="Security & password"
          subtitle="Password & 6-digit App Lock protection"
          icon={<KeyRound size={17} color={colors.primary} />}
          onPress={() => router.push("/screens/security" as never)}
        />
        <RowLink
          title={t("settings.appLock")}
          subtitle={appLockEnabled ? t("settings.appLockOn") : t("settings.appLockOff")}
          icon={<LockKeyhole size={17} color={colors.primary} />}
          onPress={() => router.push("/screens/app-lock" as never)}
        />
        <RowLink
          title={t("profile.activeSessions")}
          subtitle={
            sessionCount !== null
              ? `${sessionCount} active device${sessionCount === 1 ? "" : "s"}`
              : "View and revoke signed-in devices"
          }
          icon={<Smartphone size={17} color={colors.primary} />}
          last
          onPress={() => router.push("/screens/sessions" as never)}
        />
      </Card>

      <View style={[localStyles.actionsWrap, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
        <Action title={t("profile.logOut")} onPress={() => void handleLogout()} />
        <Action
          title={t("settings.deleteAccount")}
          destructive
          onPress={handleDeleteAccount}
        />
      </View>
    </Screen>
  );
}

const localStyles = StyleSheet.create({
  stateCard: {
    alignItems: "center",
    paddingVertical: spacing.xl,
    gap: spacing.sm,
  },
  stateIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  stateAction: {
    width: "100%",
    marginTop: spacing.sm,
  },
  centerText: {
    textAlign: "center",
  },
  bannerError: {
    backgroundColor: colors.card,
    borderColor: colors.expense,
  },
  bannerErrorText: {
    color: colors.expense,
    ...typography.caption,
  },
  heroCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primarySoft,
    borderWidth: 1.5,
    borderColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: colors.primary,
    fontFamily: fontFamily.bold,
    fontSize: 22,
  },
  heroName: {
    color: colors.text,
    ...typography.heading3,
  },
  badgesRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
    marginTop: 2,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  badgePositive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.borderSubtle,
  },
  badgeMuted: {
    backgroundColor: colors.cardElevated,
    borderColor: colors.borderSubtle,
  },
  badgeText: {
    ...typography.caption,
  },
  badgeTextPositive: {
    color: colors.primary,
    ...typography.caption,
  },
  badgeTextMuted: {
    color: colors.textSecondary,
    ...typography.caption,
  },
  infoCard: {
    gap: spacing.sm,
  },
  sectionHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  metaValue: {
    flex: 1,
    textAlign: "right",
  },
  formCard: {
    gap: spacing.md,
  },
  linksCard: {
    paddingVertical: spacing.xs,
  },
  actionsWrap: {
    gap: spacing.sm,
  },
});
