import { useEffect } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { SairaText as Text } from "../SairaText";
import { Card, Screen, Title } from "../ui";
import { colors, typography } from "../../theme";

const aliases: Record<string, string> = {
  reports: "/(tabs)/insights",
  investments: "/screens/wealth",
  "account-security": "/screens/settings",
  appearance: "/screens/settings",
  "data-backup": "/screens/cloud-sync",
};

export function DynamicScreenFallback() {
  const { screen } = useLocalSearchParams<{ screen: string }>();
  const name = Array.isArray(screen) ? screen[0] : screen;
  const destination = name ? aliases[name] : undefined;

  useEffect(() => {
    if (destination) router.replace(destination as never);
  }, [destination]);

  if (destination) return null;

  const title =
    name === "help"
      ? "Help & support"
      : name === "about"
        ? "About Finora"
        : "Feature unavailable";
  const message =
    name === "help"
      ? "Support messaging is not connected in this build. Your financial data remains stored on this device."
      : name === "about"
        ? "Finora helps you organize the financial information you choose to save on this device. Cloud accounts and external services are not connected."
        : "This destination is not configured. No sample financial information or placeholder action is shown here.";

  return (
    <Screen>
      <Title title={title} back fallback="/(tabs)" />
      <Card>
        <Text style={{ color: colors.textSecondary, ...typography.body }}>
          {message}
        </Text>
      </Card>
    </Screen>
  );
}
