import { useEffect, useState, type ComponentProps } from "react";
import { Animated, Platform, Pressable, StyleSheet, View } from "react-native";
import { Tabs, router } from "expo-router";
import {
  ChartNoAxesCombined,
  Home,
  Plus,
  ReceiptText,
  Sparkles,
  WalletCards,
  type LucideIcon,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { SairaText as Text } from "../SairaText";
import { AnimatedPressable } from "../animations/AnimatedPressable";
import { motion } from "../../animations/config";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { colors, fontFamily, radius, sizes, spacing } from "../../theme";

type BottomTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>["tabBar"]>>[0];

const ICON_SIZE = 21;
const ADD_BUTTON_INDEX = 2;

const TAB_ICONS: Record<string, LucideIcon> = {
  index: Home,
  activity: ReceiptText,
  bills: WalletCards,
  plan: Sparkles,
  insights: ChartNoAxesCombined,
};

export function FinoraTabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const visibleRoutes = state.routes.filter((route) => !descriptors[route.key]?.options.hidden);
  const focusedKey = state.routes[state.index]?.key;

  const renderTab = (route: (typeof visibleRoutes)[number]) => {
    const options = descriptors[route.key]?.options;
    const focused = focusedKey === route.key;
    const color = focused ? colors.primary : colors.textMuted;
    const Icon = TAB_ICONS[route.name] ?? Home;
    const label = options?.title ?? route.name;
    const onPress = () => {
      Haptics.selectionAsync();
      const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
      if (!event.defaultPrevented && !focused) navigateToTab(route.key);
    };
    return (
      <TabButton
        key={route.key}
        focused={focused}
        label={label}
        color={color}
        Icon={Icon}
        accessibilityLabel={options?.tabBarAccessibilityLabel ?? label}
        onPress={onPress}
        onLongPress={() => emitter.emit({ type: "tabLongPress", target: route.key })}
      />
    );
  };

  return (
    <View style={[styles.barOuter, { paddingBottom: Math.max(insets.bottom, spacing.xs) }]}>
      <View style={styles.bar}>
        {visibleRoutes.slice(0, ADD_BUTTON_INDEX).map(renderTab)}
        <View style={styles.addSlot}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add expense"
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              router.push("/add-transaction");
            }}
            style={({ pressed }) => [styles.addButton, pressed && styles.addPressed]}
          >
            <Plus size={25} color={colors.onPrimary} strokeWidth={2.5} />
          </Pressable>
        </View>
        {visibleRoutes.slice(ADD_BUTTON_INDEX).map(renderTab)}
      </View>
    </View>
  );
}

function TabButton({ focused, label, color, Icon, accessibilityLabel, onPress, onLongPress }: {
  focused: boolean;
  label: string;
  color: string;
  Icon: LucideIcon;
  accessibilityLabel: string;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const reducedMotion = useReducedMotion();
  const [active] = useState(() => new Animated.Value(focused ? 1 : 0));

  useEffect(() => {
    if (reducedMotion) {
      active.setValue(focused ? 1 : 0);
      return;
    }
    const animation = Animated.timing(active, { toValue: focused ? 1 : 0, duration: motion.progress.duration, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [active, focused, reducedMotion]);

  return (
    <AnimatedPressable
      accessibilityRole="tab"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: focused }}
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [styles.tab, pressed && styles.tabPressed]}
    >
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.activeTab, { opacity: active }]} />
      <Animated.View style={{ transform: [{ scale: active.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) }] }}>
        <Icon size={ICON_SIZE} color={color} strokeWidth={2} />
      </Animated.View>
      <Text numberOfLines={1} style={[styles.label, { color }]}>{label}</Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  barOuter: { backgroundColor: colors.background, paddingTop: spacing.sm },
  bar: {
    minHeight: sizes.tabBar,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.navigationSurface,
    borderColor: colors.borderSoft,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.pill,
    padding: spacing.xs,
    marginHorizontal: spacing.md,
    ...Platform.select({
      android: { elevation: 8 },
      ios: { shadowColor: colors.shadow, shadowOpacity: 0.18, shadowRadius: 10, shadowOffset: { width: 0, height: -3 } },
      default: {},
    }),
  },
  tab: { flex: 1, minWidth: 0, minHeight: sizes.touchTarget, alignItems: "center", justifyContent: "center", gap: spacing.xxs, borderRadius: radius.xxl },
  tabPressed: { opacity: 0.7 },
  activeTab: { backgroundColor: colors.navigationActive, borderRadius: radius.xxl },
  label: { fontFamily: fontFamily.medium, fontSize: 10, lineHeight: 13, textAlign: "center", flexShrink: 1 },
  addSlot: { flex: 1, minWidth: 0, minHeight: sizes.touchTarget, alignItems: "center", justifyContent: "center" },
  addButton: {
    width: sizes.fab,
    height: sizes.fab,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    ...Platform.select({
      android: { elevation: 6 },
      ios: { shadowColor: colors.primary, shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
      default: {},
    }),
  },
  addPressed: { opacity: 0.8 },
});
