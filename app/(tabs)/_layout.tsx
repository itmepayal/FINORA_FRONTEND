import { Tabs } from "expo-router";
import { FinoraTabBar } from "../../src/components/navigation/FinoraTabBar";
import { useTranslation } from "../../src/i18n";
import { colors } from "../../src/theme";

export default function TabLayout() {
  const { t } = useTranslation();

  return (
    <Tabs
      tabBar={(props) => <FinoraTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarPosition: "bottom",
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t("tabs.home") }} />
      <Tabs.Screen name="accounts" options={{ hidden: true }} />
      <Tabs.Screen name="activity" options={{ hidden: true }} />
      <Tabs.Screen
        name="bills"
        options={{
          title: t("tabs.billing"),
          tabBarAccessibilityLabel: "Billing and subscriptions",
        }}
      />
      <Tabs.Screen name="insights" options={{ title: t("tabs.insights") }} />
      <Tabs.Screen name="plan" options={{ title: t("tabs.finoAi") }} />
    </Tabs>
  );
}
