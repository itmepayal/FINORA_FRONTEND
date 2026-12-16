import { useCallback, useState } from "react";
import { RefreshControl, StyleSheet, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import * as Network from "expo-network";
import { Cloud, CloudOff, Download, RefreshCw } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { useFeedback } from "../../../components/FeedbackProvider";
import { Action, Card, Screen } from "../../../components/ui";
import { Header, styles } from "../../../components/shared/UtilityScreenShared";
import { useTransactions } from "../../../store/transactions";
import { useSyncStore } from "../../../store/sync/sync.store";
import { getAuthSession } from "../../auth/services/authSession.service";
import { colors, fontFamily, spacing } from "../../../theme";

export function CloudSyncScreen() {
  const localCount = useTransactions((s) => s.transactions.length);
  const { toast, showMessage } = useFeedback();

  const status = useSyncStore((s) => s.status);
  const lastSyncedAt = useSyncStore((s) => s.lastSyncedAt);
  const devices = useSyncStore((s) => s.devices);
  const counts = useSyncStore((s) => s.counts);
  const isLoadingStatus = useSyncStore((s) => s.isLoadingStatus);
  const isSyncing = useSyncStore((s) => s.isSyncing);
  const isExporting = useSyncStore((s) => s.isExporting);
  const syncError = useSyncStore((s) => s.error);
  const fetchSyncStatus = useSyncStore((s) => s.fetchSyncStatus);
  const syncNow = useSyncStore((s) => s.syncNow);
  const exportBackup = useSyncStore((s) => s.exportBackup);

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  const loadSyncState = useCallback(async () => {
    setStatusMessage("");
    try {
      const net = await Network.getNetworkStateAsync();
      const online = Boolean(
        net.isConnected && net.isInternetReachable !== false,
      );
      setIsOnline(online);

      const session = await getAuthSession().catch(() => ({
        status: "unauthenticated" as const,
      }));
      const authed = session.status === "authenticated";
      setIsAuthenticated(authed);

      if (!online) {
        setStatusMessage(
          "No internet connection. Your saved data remains on this device.",
        );
        return;
      }
      if (!authed) {
        setStatusMessage(
          "Sign in to enable Finora cloud sync and cross-device backup.",
        );
        return;
      }

      await fetchSyncStatus();
    } catch {
      setStatusMessage("Could not check cloud sync status.");
    }
  }, [fetchSyncStatus]);

  useFocusEffect(
    useCallback(() => {
      void loadSyncState();
    }, [loadSyncState]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await loadSyncState();
    } finally {
      setRefreshing(false);
    }
  };

  const handleSyncNow = async (full = false) => {
    if (isSyncing) return;
    if (!isOnline) {
      showMessage({
        title: "Offline",
        message: "Connect to the internet to sync with Finora Cloud.",
        variant: "warning",
      });
      return;
    }
    try {
      await syncNow({ full });
      toast.success("Cloud sync completed");
    } catch (err) {
      showMessage({
        title: "Sync failed",
        message:
          err instanceof Error ? err.message : "Could not synchronize data.",
        variant: "error",
      });
    }
  };

  const handleExportBackup = async () => {
    if (isExporting) return;
    if (!isOnline) {
      showMessage({
        title: "Offline",
        message: "Connect to the internet to export your cloud backup.",
        variant: "warning",
      });
      return;
    }
    try {
      await exportBackup();
      toast.success("Financial backup exported");
    } catch (err) {
      showMessage({
        title: "Export failed",
        message:
          err instanceof Error ? err.message : "Could not export backup.",
        variant: "error",
      });
    }
  };

  const lastSyncedLabel = lastSyncedAt
    ? new Date(lastSyncedAt).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : "Never synced on this device";

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void onRefresh()}
          colors={[colors.primary]}
          tintColor={colors.primary}
        />
      }
    >
      <Header title="Cloud sync" />

      {!isOnline || !isAuthenticated ? (
        <>
          <View style={styles.emptyWrap}>
            <View
              style={[styles.bigIcon, { backgroundColor: colors.cardElevated }]}
            >
              <CloudOff size={38} color={colors.warning} />
            </View>
            <Text style={styles.h2}>
              {!isOnline ? "Internet nahi hai" : "Sign in required"}
            </Text>
            <Text style={styles.mutedCenter}>
              {!isOnline
                ? "Apka data phone par safe hai. Internet aane par cloud sync kar sakte hain."
                : "Sign in to sync your Finora accounts, transactions, budgets, and goals across devices."}
            </Text>
            <Card style={styles.warningCard}>
              <Text
                style={{
                  color: colors.warning,
                  fontFamily: fontFamily.medium,
                }}
              >
                {localCount} locally saved entr{localCount === 1 ? "y" : "ies"}
              </Text>
            </Card>
            {statusMessage ? (
              <Text style={styles.mutedCenter}>{statusMessage}</Text>
            ) : null}
          </View>
          <View style={styles.actions}>
            <Action
              title={isLoadingStatus ? "Checking…" : "Try again"}
              onPress={() => void loadSyncState()}
              disabled={isLoadingStatus}
            />
            <Action
              title="Continue offline"
              secondary
              onPress={() => router.replace("/(tabs)" as never)}
            />
          </View>
        </>
      ) : (
        <View style={localStyles.content}>
          <Card style={localStyles.heroCard}>
            <View style={localStyles.row}>
              <View style={localStyles.iconCircle}>
                <Cloud size={22} color={colors.primary} />
              </View>
              <View style={localStyles.flex}>
                <Text style={styles.h2}>
                  {isSyncing
                    ? "Syncing..."
                    : status === "error"
                      ? "Sync attention needed"
                      : "Finora Cloud active"}
                </Text>
                <Text style={styles.muted}>Last synced: {lastSyncedLabel}</Text>
              </View>
            </View>
            {syncError ? (
              <Text style={localStyles.errorText}>{syncError}</Text>
            ) : null}
          </Card>

          {counts ? (
            <Card style={localStyles.countsCard}>
              <Text style={styles.section}>Server records</Text>
              <View style={localStyles.grid}>
                {(
                  [
                    ["Accounts", counts.accounts],
                    ["Transactions", counts.transactions],
                    ["Budgets", counts.budgets],
                    ["Goals", counts.goals],
                    ["Bills", counts.bills],
                    ["Splits", counts.splits],
                    [
                      "Wealth",
                      counts.investments + counts.assets + counts.liabilities,
                    ],
                  ] as const
                ).map(([label, value]) => (
                  <View key={label} style={localStyles.statBox}>
                    <Text style={localStyles.statValue}>{value}</Text>
                    <Text style={styles.muted}>{label}</Text>
                  </View>
                ))}
              </View>
            </Card>
          ) : null}

          {devices.length > 0 ? (
            <Card style={localStyles.countsCard}>
              <Text style={styles.section}>
                Synced devices ({devices.length})
              </Text>
              {devices.slice(0, 3).map((dev) => (
                <View key={dev.deviceId} style={localStyles.deviceRow}>
                  <Text style={styles.noticeTitle}>{dev.deviceId}</Text>
                  <Text style={styles.muted}>
                    {dev.lastSyncedAt
                      ? new Date(dev.lastSyncedAt).toLocaleDateString("en-IN")
                      : "Pending"}
                  </Text>
                </View>
              ))}
            </Card>
          ) : null}

          <View style={styles.actions}>
            <Action
              title={isSyncing ? "Syncing…" : "Sync now"}
              icon={<RefreshCw size={16} color={colors.background} />}
              onPress={() => void handleSyncNow(false)}
              disabled={isSyncing}
              loading={isSyncing}
            />
            <Action
              title={isExporting ? "Exporting…" : "Export JSON backup"}
              secondary
              icon={<Download size={16} color={colors.primary} />}
              onPress={() => void handleExportBackup()}
              disabled={isExporting}
              loading={isExporting}
            />
            <Text style={styles.mutedCenter}>
              Exported backups are unencrypted JSON snapshots of your financial
              records (excluding passwords and auth tokens).
            </Text>
          </View>
        </View>
      )}
    </Screen>
  );
}

const localStyles = StyleSheet.create({
  content: { gap: spacing.md, paddingBottom: spacing.xl },
  heroCard: { gap: spacing.sm },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  flex: { flex: 1, minWidth: 0 },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.cardElevated,
    alignItems: "center",
    justifyContent: "center",
  },
  countsCard: { gap: spacing.sm },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  statBox: {
    minWidth: "28%",
    paddingVertical: spacing.xs,
  },
  statValue: {
    fontFamily: fontFamily.bold,
    fontSize: 18,
    color: colors.text,
  },
  deviceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  errorText: {
    color: colors.expense,
    fontFamily: fontFamily.medium,
    fontSize: 13,
  },
});
