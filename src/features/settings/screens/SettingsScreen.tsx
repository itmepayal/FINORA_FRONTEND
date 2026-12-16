import { useState, useEffect } from "react";
import { Alert, Modal, Pressable, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import {
  Bell,
  Check,
  Cloud,
  FileDown,
  Globe,
  Landmark,
  LockKeyhole,
  Paperclip,
  Shield,
  Sparkles,
  UserRound,
  Wallet,
  X,
} from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Action, Card, RowLink, Screen, Title } from "../../../components/ui";
import { useFeedback } from "../../../components/FeedbackProvider";
import { useTransactions } from "../../../store/transactions";
import { colors, radius, spacing, typography } from "../../../theme";
import { exportExcelCompatibleCsv, exportPdf } from "../../../utils/report-export";
import { styles } from "../../../components/shared/ManagementScreenShared";
import { usePremiumAccess } from "../../premium/usePremiumAccess";
import { SettingsToggleRow } from "../SettingsToggleRow";
import { SUPPORTED_LANGUAGES, useTranslation, type SupportedLanguage } from "../../../i18n";
import { getAuthSession } from "../../auth/services/authSession.service";
import { deleteMyAccount } from "../../../services/userApi.service";
import { useSettingsStore } from "../../../store/settings/settings.store";

export function SettingsScreen() {
  const premium = usePremiumAccess();
  const preferences = useTransactions((state) => state.preferences);
  const setPreference = useTransactions((state) => state.setPreference);
  const transactions = useTransactions((state) => state.transactions);
  const { showMessage, toast } = useFeedback();
  const { t, language, setLanguage } = useTranslation();
  const [languageModalOpen, setLanguageModalOpen] = useState(false);
  const backendPrefs = useSettingsStore((s) => s.preferences);
  const fetchBackendPrefs = useSettingsStore((s) => s.fetchPreferences);
  const updateBackendPrefs = useSettingsStore((s) => s.updatePreferences);

  useEffect(() => {
    void getAuthSession().then((session) => {
      if (session.status === "authenticated") {
        void fetchBackendPrefs();
      }
    });
  }, [fetchBackendPrefs]);

  const info = (title: string, message: string, variant: "info" | "warning" = "info") =>
    showMessage({ title, message, variant });

  const toggle = (key: keyof typeof preferences, available: boolean) => {
    if (!available) {
      info(t("common.unavailable"), "This feature needs a supported Finora service. The setting remains off.");
      return;
    }
    const nextValue = !preferences[key];
    setPreference(key, nextValue);
    void getAuthSession().then((session) => {
      if (session.status === "authenticated") {
        void updateBackendPrefs({ [key]: nextValue }).catch((err) => {
          setPreference(key, !nextValue);
          toast.error(err instanceof Error ? err.message : "Could not save setting.");
        });
      }
    });
  };

  const exportData = async (kind: "csv" | "pdf") => {
    try {
      if (kind === "csv") await exportExcelCompatibleCsv(transactions, "All time");
      else await exportPdf(transactions, "All time");
    } catch (error) {
      info("Export unavailable", error instanceof Error ? error.message : "Couldn’t export your data.", "warning");
    }
  };

  const handleSelectLanguage = async (lang: SupportedLanguage) => {
    await setLanguage(lang);
    setLanguageModalOpen(false);
    toast.success(t("settings.languageUpdated"));

    const session = await getAuthSession();
    if (session.status === "authenticated") {
      try {
        await updateBackendPrefs({ language: lang });
      } catch {
        // Local language persistence still succeeds if offline
      }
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
              const session = await getAuthSession();
              if (session.status !== "authenticated") {
                info(
                  t("common.unavailable"),
                  "Sign in first to delete an account.",
                  "warning",
                );
                return;
              }
              try {
                await deleteMyAccount();
                toast.info(t("settings.accountDeleted"));
                router.replace("/auth/login" as never);
              } catch (error) {
                info(
                  t("common.error"),
                  error instanceof Error ? error.message : "Could not delete account.",
                  "warning",
                );
              }
            })();
          },
        },
      ],
    );
  };

  const toggleRow = (
    title: string,
    subtitle: string,
    icon: React.ReactNode,
    key: keyof typeof preferences,
    available: boolean,
    last = false,
  ) => (
    <SettingsToggleRow
      title={title}
      subtitle={subtitle}
      icon={icon}
      isSwitch={key === "hideBalance"}
      checked={preferences.hideBalance}
      last={last}
      onPress={() => {
        if (key === "appLock") router.push("/screens/app-lock" as never);
        else if (key === "cloudBackup") router.push("/screens/cloud-sync" as never);
        else if (key === "upiTracking" || key === "notifications")
          router.push("/screens/permission-consent" as never);
        else toggle(key, available);
      }}
    />
  );

  const currentLangMeta =
    SUPPORTED_LANGUAGES.find((item) => item.code === language) ?? SUPPORTED_LANGUAGES[0];

  return (
    <Screen>
      <Title title={t("settings.title")} back fallback="/(tabs)" />
      <Card style={{ paddingVertical: spacing.sm }}>
        <RowLink
          title="Account"
          subtitle="Profile details, verification, security & sessions"
          icon={<UserRound size={17} color={colors.primary} />}
          last
          onPress={() => router.push("/screens/account" as never)}
        />
      </Card>
      <Card style={{ paddingVertical: spacing.sm }}>
        {toggleRow(
          t("settings.notifications"),
          preferences.notifications ? t("settings.notificationsOn") : t("settings.notificationsOff"),
          <Bell size={17} color={colors.primary} />,
          "notifications",
          true,
        )}
        {toggleRow(
          t("settings.upiTracking"),
          t("settings.upiTrackingSub"),
          <Landmark size={17} color={colors.primary} />,
          "upiTracking",
          false,
        )}
        {toggleRow(
          t("settings.appLock"),
          preferences.appLock ? t("settings.appLockOn") : t("settings.appLockOff"),
          <LockKeyhole size={17} color={colors.primary} />,
          "appLock",
          true,
        )}
        {toggleRow(
          t("settings.hideBalance"),
          t("settings.hideBalanceSub"),
          <Wallet size={17} color={colors.primary} />,
          "hideBalance",
          true,
        )}
        {toggleRow(
          t("settings.cloudBackup"),
          "Sync status, incremental pull & JSON backup",
          <Cloud size={17} color={colors.primary} />,
          "cloudBackup",
          true,
          false,
        )}
        <RowLink
          title="Receipts & attachments"
          subtitle="View, upload, preview, and manage transaction receipts"
          icon={<Paperclip size={17} color={colors.primary} />}
          last
          onPress={() => router.push("/screens/attachments" as never)}
        />
      </Card>

      <Card style={{ paddingVertical: spacing.sm }}>
        <RowLink
          title={t("settings.subscription")}
          subtitle={
            premium.loading
              ? t("common.loading")
              : premium.hasPremiumAccess
                ? "Premium active"
                : premium.status === "expired"
                  ? "Expired · renew to restore access"
                  : "Billing unavailable · view Premium status"
          }
          icon={<Sparkles size={17} color={colors.primary} />}
          last
          onPress={() => router.push("/screens/premium" as never)}
        />
      </Card>

      <Card style={{ paddingVertical: spacing.sm }}>
        {[
          {
            title: t("settings.language"),
            subtitle: currentLangMeta.nativeLabel,
            value: currentLangMeta.nativeLabel,
            icon: <Globe size={17} color={colors.primary} />,
            onPress: () => setLanguageModalOpen(true),
          },
          {
            title: t("settings.currency"),
            subtitle: `${backendPrefs?.currency ?? "INR"} (₹)`,
            value: backendPrefs?.currency ?? "INR",
            icon: <Wallet size={17} color={colors.primary} />,
            onPress: () =>
              info(t("settings.currency"), "Only Indian Rupees (INR) are supported for financial calculations in this build."),
          },
          {
            title: t("settings.exportCsv"),
            subtitle: t("settings.exportCsvSub"),
            icon: <FileDown size={17} color={colors.primary} />,
            onPress: () => void exportData("csv"),
          },
          {
            title: t("settings.exportPdf"),
            subtitle: t("settings.exportPdfSub"),
            icon: <FileDown size={17} color={colors.primary} />,
            onPress: () => void exportData("pdf"),
          },
          {
            title: t("settings.privacyPolicy"),
            subtitle: t("settings.privacyPolicySub"),
            icon: <Shield size={17} color={colors.primary} />,
            onPress: () => info(t("settings.privacyPolicy"), t("settings.privacyPolicySub")),
          },
        ].map((row, idx, arr) => (
          <RowLink
            key={row.title}
            title={row.title}
            subtitle={row.subtitle}
            value={row.value}
            icon={row.icon}
            last={idx === arr.length - 1}
            onPress={row.onPress}
          />
        ))}
      </Card>

      <Action
        title={t("settings.deleteAccount")}
        destructive
        onPress={handleDeleteAccount}
      />

      <Modal
        visible={languageModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setLanguageModalOpen(false)}
      >
        <View style={langStyles.backdrop}>
          <View style={langStyles.sheet}>
            <View style={langStyles.header}>
              <Text style={langStyles.title}>{t("settings.selectLanguage")}</Text>
              <Pressable onPress={() => setLanguageModalOpen(false)} hitSlop={10}>
                <X size={20} color={colors.textSecondary} />
              </Pressable>
            </View>
            {SUPPORTED_LANGUAGES.map((item) => {
              const selected = item.code === language;
              return (
                <Pressable
                  key={item.code}
                  onPress={() => void handleSelectLanguage(item.code)}
                  style={[langStyles.option, selected && langStyles.optionSelected]}
                >
                  <View>
                    <Text style={langStyles.optionTitle}>{item.nativeLabel}</Text>
                    <Text style={styles.muted}>{item.label}</Text>
                  </View>
                  {selected ? <Check size={18} color={colors.primary} /> : null}
                </Pressable>
              );
            })}
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const langStyles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.65)",
    justifyContent: "center",
    padding: spacing.lg,
  },
  sheet: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.xs,
  },
  title: {
    ...typography.heading3,
    color: colors.text,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  optionSelected: {
    borderColor: colors.primary,
  },
  optionTitle: {
    ...typography.bodyLarge,
    color: colors.text,
  },
});
