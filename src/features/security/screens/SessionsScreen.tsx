import { useCallback, useEffect, useState } from "react";
import { Alert, Pressable, RefreshControl, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { Smartphone } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Action, Card, Screen, Title } from "../../../components/ui";
import { useFeedback } from "../../../components/FeedbackProvider";
import { getAuthSession } from "../../auth/services/authSession.service";
import {
  fetchActiveSessions,
  logoutAllSessions,
  revokeSessionById,
  type ActiveSessionItem,
} from "../../../services/userApi.service";
import { useTranslation } from "../../../i18n";
import { colors, radius, spacing, typography } from "../../../theme";
import { styles as sharedStyles } from "../../../components/shared/ManagementScreenShared";
import { SessionsSkeleton } from "../components/SessionsSkeleton";

export function SessionsScreen() {
  const { showMessage, toast } = useFeedback();
  const { t } = useTranslation();

  const [sessions, setSessions] = useState<ActiveSessionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const loadSessions = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setErrorMsg(null);
    try {
      const session = await getAuthSession();
      if (session.status !== "authenticated") {
        setSessions([]);
        setErrorMsg("Sign in to view your active sessions.");
        return;
      }
      const list = await fetchActiveSessions();
      setSessions(list);
    } catch (error) {
      if (!isRefresh) {
        setErrorMsg(error instanceof Error ? error.message : "Could not load sessions.");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  const confirmRevoke = (sessionId: string) => {
    Alert.alert("Revoke session?", "This device will be signed out immediately.", [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("profile.revokeSession"),
        style: "destructive",
        onPress: () => {
          void (async () => {
            setRevokingId(sessionId);
            try {
              await revokeSessionById(sessionId);
              setSessions((prev) => prev.filter((item) => item._id !== sessionId));
              toast.success("Session revoked");
            } catch (error) {
              showMessage({
                title: t("common.error"),
                message: error instanceof Error ? error.message : "Could not revoke session.",
                variant: "error",
              });
            } finally {
              setRevokingId(null);
            }
          })();
        },
      },
    ]);
  };

  const confirmLogoutAll = () => {
    Alert.alert(
      t("profile.logoutAllDevices"),
      "All active sessions on every device will be signed out.",
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("common.confirm"),
          style: "destructive",
          onPress: () => {
            void (async () => {
              try {
                await logoutAllSessions();
                router.replace("/auth/login" as never);
              } catch (error) {
                showMessage({
                  title: t("common.error"),
                  message: error instanceof Error ? error.message : "Could not log out all devices.",
                  variant: "error",
                });
              }
            })();
          },
        },
      ],
    );
  };

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void loadSessions(true)}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
    >
      <Title title={t("profile.activeSessions")} back fallback="/screens/security" />

      {loading ? (
        <SessionsSkeleton />
      ) : errorMsg ? (
        <Card style={{ gap: spacing.sm }}>
          <Text style={sharedStyles.body}>{errorMsg}</Text>
          <Action title={t("common.retry")} onPress={() => void loadSessions()} />
        </Card>
      ) : sessions.length === 0 ? (
        <Card>
          <Text style={sharedStyles.muted}>{t("profile.noActiveSessions")}</Text>
        </Card>
      ) : (
        <Card style={{ paddingVertical: spacing.xs }}>
          {sessions.map((item, idx) => (
            <View
              key={item._id}
              style={[
                localStyles.row,
                idx === sessions.length - 1 && { borderBottomWidth: 0 },
              ]}
            >
              <View style={localStyles.iconBox}>
                <Smartphone size={18} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={sharedStyles.bodyMedium}>
                  {item.deviceId || "Finora Mobile Device"}
                </Text>
                <Text style={sharedStyles.muted}>
                  Started {new Date(item.createdAt).toLocaleDateString()}
                </Text>
                <Text style={sharedStyles.muted}>
                  Expires {new Date(item.expiresAt).toLocaleDateString()}
                </Text>
              </View>
              <Pressable
                disabled={revokingId === item._id}
                onPress={() => confirmRevoke(item._id)}
                hitSlop={8}
                style={({ pressed }) => [localStyles.revokeBtn, pressed && { opacity: 0.7 }]}
              >
                <Text style={localStyles.revokeText}>
                  {revokingId === item._id ? "…" : t("profile.revokeSession")}
                </Text>
              </Pressable>
            </View>
          ))}
        </Card>
      )}

      {sessions.length > 0 ? (
        <Action
          title={t("profile.logoutAllDevices")}
          destructive
          onPress={confirmLogoutAll}
        />
      ) : null}
    </Screen>
  );
}

const localStyles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderSubtle,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  revokeBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.expenseCard,
  },
  revokeText: {
    color: colors.expense,
    ...typography.caption,
  },
});
