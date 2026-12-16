import { useCallback, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { KeyRound, ShieldCheck } from "lucide-react-native";
import { SairaText as Text } from "../../src/components/SairaText";
import { Action, Card, RowLink, Screen, Title } from "../../src/components/ui";
import { useFeedback } from "../../src/components/FeedbackProvider";
import { useTransactions } from "../../src/store/transactions";
import { AppLockScreen } from "../../src/features/security";
import { isPinConfigured } from "../../src/features/security/services/appLock.service";
import { colors, radius, spacing } from "../../src/theme";
import { styles as sharedStyles } from "../../src/components/shared/ManagementScreenShared";

export default function AppLockRoute() {
  const enabled = useTransactions((s) => s.preferences.appLock);
  const { gallery } = useLocalSearchParams<{ gallery?: string }>();
  const { toast } = useFeedback();

  const [pinConfigured, setPinConfigured] = useState(false);
  const [activeFlow, setActiveFlow] = useState<"none" | "setup" | "change" | "disable">("none");

  const refreshState = useCallback(async () => {
    const hasPin = await isPinConfigured();
    setPinConfigured(hasPin);
  }, []);

  useEffect(() => {
    void refreshState();
  }, [refreshState, enabled]);

  if (!enabled && !pinConfigured) {
    return (
      <AppLockScreen
        mode="setup"
        onCancel={() => (router.canGoBack() ? router.back() : router.replace("/screens/settings" as never))}
        onUnlock={() => {
          toast.success("App Lock enabled");
          if (gallery === "1") router.back();
          else router.replace("/screens/settings" as never);
        }}
      />
    );
  }

  if (activeFlow !== "none") {
    return (
      <AppLockScreen
        mode={activeFlow}
        onCancel={() => setActiveFlow("none")}
        onUnlock={() => {
          const completed = activeFlow;
          setActiveFlow("none");
          void refreshState();
          if (completed === "change") {
            toast.success("PIN updated successfully");
          } else if (completed === "disable") {
            toast.info("App Lock disabled");
            if (router.canGoBack()) router.back();
          }
        }}
      />
    );
  }

  return (
    <Screen>
      <Title title="App lock" back fallback="/screens/settings" />

      <Card style={localStyles.statusCard}>
        <View style={localStyles.statusIcon}>
          <ShieldCheck size={24} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={sharedStyles.bodyMedium}>PIN protection active</Text>
          <Text style={sharedStyles.muted}>
            Finora locks automatically when moved to the background
          </Text>
        </View>
      </Card>

      <Card style={{ paddingVertical: spacing.xs }}>
        <RowLink
          title="Change PIN"
          subtitle="Verify current PIN and set a new 6-digit PIN"
          icon={<KeyRound size={17} color={colors.primary} />}
          last
          onPress={() => setActiveFlow("change")}
        />
      </Card>

      <Action
        title="Disable App Lock"
        destructive
        onPress={() => setActiveFlow("disable")}
      />
    </Screen>
  );
}

const localStyles = StyleSheet.create({
  statusCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  statusIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
});
