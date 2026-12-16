import { useCallback, useEffect, useState } from "react";
import { RefreshControl, StyleSheet, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeyRound, LockKeyhole, ShieldCheck, Smartphone } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Action, Card, RowLink, Screen, Title } from "../../../components/ui";
import { PasswordInput } from "../../../components/ui/index";
import { useFeedback } from "../../../components/FeedbackProvider";
import { useTransactions } from "../../../store/transactions";
import {
  getAuthSession,
  getCachedUser,
  type CachedAuthUser,
} from "../../auth/services/authSession.service";
import { changePassword, fetchMyProfile } from "../../../services/userApi.service";
import { useSettingsStore } from "../../../store/settings/settings.store";
import { useTranslation } from "../../../i18n";
import { colors, radius, sizes, spacing } from "../../../theme";
import { styles as sharedStyles } from "../../../components/shared/ManagementScreenShared";
import { SettingsToggleRow } from "../../settings/SettingsToggleRow";
import { AppLockScreen } from "./AppLockScreen";
import { SecuritySkeleton } from "../components/SecuritySkeleton";
import {
  isPinConfigured,
  subscribePinChange,
} from "../services/appLock.service";

export function SecurityScreen() {
  const { showMessage, toast } = useFeedback();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const appLockEnabled = useTransactions((state) => state.preferences.appLock);

  const [user, setUser] = useState<CachedAuthUser | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [currentError, setCurrentError] = useState<string | undefined>();
  const [newError, setNewError] = useState<string | undefined>();
  const [confirmError, setConfirmError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);
  const [pinConfigured, setPinConfigured] = useState(false);
  const [pinFlow, setPinFlow] = useState<"none" | "setup" | "change" | "disable">("none");

  const auditLogs = useSettingsStore((s) => s.auditLogs);
  const auditPagination = useSettingsStore((s) => s.auditPagination);
  const loadingAuditLogs = useSettingsStore((s) => s.loadingAuditLogs);
  const auditError = useSettingsStore((s) => s.error);
  const fetchAuditLogs = useSettingsStore((s) => s.fetchAuditLogs);
  const loadMoreAuditLogs = useSettingsStore((s) => s.loadMoreAuditLogs);

  const loadSecurityState = useCallback(async (isRefresh = false) => {
    setLoadError(null);
    if (isRefresh) setRefreshing(true);

    let hasCached = false;
    try {
      const [cached, hasPin] = await Promise.all([
        getCachedUser(),
        isPinConfigured(),
      ]);
      setPinConfigured(hasPin);
      if (cached) {
        hasCached = true;
        setUser(cached);
        setInitialLoading(false);
      }

      const session = await getAuthSession();
      if (session.status === "authenticated") {
        const [profile] = await Promise.all([
          fetchMyProfile(),
          fetchAuditLogs({ page: 1, refresh: isRefresh }),
        ]);
        setUser(profile.user);
      }
    } catch (err) {
      if (!hasCached && !isRefresh) {
        setLoadError(
          err instanceof Error ? err.message : "Could not load security details.",
        );
      }
    } finally {
      setInitialLoading(false);
      setRefreshing(false);
    }
  }, [fetchAuditLogs]);

  const refreshPinState = useCallback(async () => {
    const hasPin = await isPinConfigured();
    setPinConfigured(hasPin);
  }, []);

  useEffect(() => {
    const unsubPin = subscribePinChange((exists) => {
      setPinConfigured(exists);
    });
    return () => {
      unsubPin();
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadSecurityState(false);
      void refreshPinState();
    }, [loadSecurityState, refreshPinState]),
  );

  const handleToggleAppLock = () => {
    if (appLockEnabled && pinConfigured) {
      setPinFlow("disable");
    } else {
      setPinFlow("setup");
    }
  };

  if (pinFlow !== "none") {
    return (
      <AppLockScreen
        mode={pinFlow}
        onCancel={() => setPinFlow("none")}
        onUnlock={() => {
          const completed = pinFlow;
          setPinFlow("none");
          void refreshPinState();
          if (completed === "setup") {
            toast.success("App Lock enabled");
          } else if (completed === "change") {
            toast.success("PIN updated successfully");
          } else if (completed === "disable") {
            toast.info("App Lock disabled");
          }
        }}
      />
    );
  }

  const handleChangePassword = async () => {
    let hasError = false;
    if (!currentPassword.trim()) {
      setCurrentError("Enter your current password.");
      hasError = true;
    } else {
      setCurrentError(undefined);
    }

    if (newPassword.length < 8) {
      setNewError("New password must be at least 8 characters.");
      hasError = true;
    } else {
      setNewError(undefined);
    }

    if (confirmPassword !== newPassword) {
      setConfirmError("Passwords do not match.");
      hasError = true;
    } else {
      setConfirmError(undefined);
    }

    if (hasError) return;

    const session = await getAuthSession();
    if (session.status !== "authenticated") {
      showMessage({
        title: t("common.unavailable"),
        message: "Please sign in to update your password.",
        variant: "info",
      });
      return;
    }

    setSaving(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success(t("profile.passwordUpdated"));
    } catch (error) {
      showMessage({
        title: t("common.error"),
        message: error instanceof Error ? error.message : "Could not change password.",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void loadSecurityState(true)}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
    >
      <Title title="Security" back fallback="/screens/profile" />

      {initialLoading ? (
        <SecuritySkeleton />
      ) : loadError && !user ? (
        <Card style={{ alignItems: "center", gap: spacing.sm, paddingVertical: spacing.xl }}>
          <Text style={sharedStyles.bodyMedium}>Security details unavailable</Text>
          <Text style={[sharedStyles.muted, { textAlign: "center" }]}>{loadError}</Text>
          <View style={{ width: "100%", marginTop: spacing.xs }}>
            <Action title={t("common.retry")} onPress={() => void loadSecurityState(false)} />
          </View>
        </Card>
      ) : (
        <>
          <Card style={localStyles.statusCard}>
            <View style={localStyles.statusIcon}>
              <ShieldCheck size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={sharedStyles.bodyMedium}>Account protection</Text>
              <Text style={sharedStyles.muted}>
                {appLockEnabled && pinConfigured
                  ? "App Lock (6-digit PIN) enabled"
                  : "App Lock is currently off"}
              </Text>
            </View>
          </Card>

          <Card style={localStyles.linksCard}>
            <SettingsToggleRow
              title={t("settings.appLock")}
              subtitle={
                appLockEnabled && pinConfigured
                  ? "Enabled · Protect Finora with a 6-digit PIN"
                  : "Off · Protect Finora with a 6-digit PIN"
              }
              icon={<LockKeyhole size={17} color={colors.primary} />}
              isSwitch
              checked={Boolean(appLockEnabled && pinConfigured)}
              onPress={handleToggleAppLock}
            />
            <RowLink
              title={appLockEnabled && pinConfigured ? "Change 6-digit PIN" : "Set up 6-digit PIN"}
              subtitle={
                appLockEnabled && pinConfigured
                  ? "Verify current PIN and set a new 6-digit PIN"
                  : "Create a 6-digit PIN to lock Finora"
              }
              icon={<KeyRound size={17} color={colors.primary} />}
              last
              onPress={() => setPinFlow(appLockEnabled && pinConfigured ? "change" : "setup")}
            />
          </Card>

          <Card style={localStyles.linksCard}>
            <RowLink
              title={t("profile.activeSessions")}
              subtitle="View and revoke signed-in devices"
              icon={<Smartphone size={17} color={colors.primary} />}
              last
              onPress={() => router.push("/screens/sessions" as never)}
            />
          </Card>

          {user?.authProvider !== "google" ? (
            <View style={{ paddingBottom: Math.max(insets.bottom, spacing.md) }}>
              <Card style={localStyles.passwordCard}>
                <View style={localStyles.sectionHead}>
                  <View style={localStyles.keyIconBox}>
                    <KeyRound size={17} color={colors.primary} />
                  </View>
                  <Text style={sharedStyles.sectionTitle}>{t("profile.changePassword")}</Text>
                </View>

                <PasswordInput
                  label={t("profile.currentPassword")}
                  value={currentPassword}
                  onChangeText={(v) => {
                    setCurrentPassword(v);
                    if (currentError) setCurrentError(undefined);
                  }}
                  error={currentError}
                  editable={!saving}
                  placeholder={t("profile.currentPassword")}
                />

                <PasswordInput
                  label={t("profile.newPassword")}
                  value={newPassword}
                  onChangeText={(v) => {
                    setNewPassword(v);
                    if (newError) setNewError(undefined);
                    if (confirmError && v === confirmPassword) {
                      setConfirmError(undefined);
                    }
                  }}
                  error={newError}
                  editable={!saving}
                  description="Minimum 8 characters with uppercase, lowercase, and a number."
                  placeholder={t("profile.newPassword")}
                />

                <PasswordInput
                  label="Confirm password"
                  value={confirmPassword}
                  onChangeText={(v) => {
                    setConfirmPassword(v);
                    if (confirmError) setConfirmError(undefined);
                  }}
                  error={confirmError}
                  editable={!saving}
                  placeholder="Confirm password"
                />

                <View style={localStyles.submitWrap}>
                  <Action
                    title={saving ? t("common.loading") : t("profile.updatePassword")}
                    onPress={() => {
                      if (!saving) void handleChangePassword();
                    }}
                  />
                </View>
              </Card>
            </View>
          ) : null}
          <View style={{ gap: spacing.xs, paddingBottom: Math.max(insets.bottom, spacing.md) }}>
            <Text style={sharedStyles.sectionTitle}>Security & activity log</Text>
            <Card style={localStyles.passwordCard}>
              {auditError && auditLogs.length === 0 ? (
                <>
                  <Text style={sharedStyles.muted}>{auditError}</Text>
                  <Action title="Retry" secondary onPress={() => void fetchAuditLogs({ page: 1, refresh: true })} />
                </>
              ) : loadingAuditLogs && auditLogs.length === 0 ? (
                <Text style={sharedStyles.muted}>Loading security activity...</Text>
              ) : auditLogs.length === 0 ? (
                <Text style={sharedStyles.muted}>No security or financial audit events recorded yet.</Text>
              ) : (
                <>
                  {auditLogs.map((entry) => (
                    <View key={entry._id} style={localStyles.auditRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={sharedStyles.bodyMedium}>{entry.action}</Text>
                        <Text style={sharedStyles.muted}>
                          {entry.resourceType} · {new Date(entry.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                        </Text>
                      </View>
                    </View>
                  ))}
                  {auditPagination?.hasNextPage ? (
                    <Action title="Load more activity" secondary onPress={() => void loadMoreAuditLogs()} />
                  ) : null}
                </>
              )}
            </Card>
          </View>
        </>
      )}
    </Screen>
  );
}

const localStyles = StyleSheet.create({
  statusCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
  },
  statusIcon: {
    width: sizes.avatar,
    height: sizes.avatar,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  linksCard: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  passwordCard: {
    padding: spacing.md,
    gap: spacing.md,
  },
  sectionHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  keyIconBox: {
    width: sizes.avatar,
    height: sizes.avatar,
    borderRadius: radius.md,
    backgroundColor: colors.cardElevated,
    alignItems: "center",
    justifyContent: "center",
  },
  submitWrap: {
    marginTop: spacing.xs,
  },
  auditRow: {
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
});
