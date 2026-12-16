import { type ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ChevronRight } from "lucide-react-native";

import { SairaText as Text } from "../SairaText";
import { AnimatedPressable } from "../animations/AnimatedPressable";
import { colors, radius, sizes, spacing, typography } from "../../theme";

export function RowLink({
  title,
  subtitle,
  value,
  valueColor,
  icon,
  last = false,
  onPress,
}: {
  title: string;
  subtitle?: string;
  value?: string;
  valueColor?: string;
  icon?: ReactNode;
  last?: boolean;
  onPress?: () => void;
}) {
  return (
    <AnimatedPressable
      accessibilityRole={onPress ? "button" : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [s.row, !last && s.rowDivider, pressed && s.pressed]}
    >
      {icon ? <View style={s.rowIcon}>{icon}</View> : null}
      <View style={s.flex}>
        <Text numberOfLines={1} ellipsizeMode="tail" style={s.rowTitle}>
          {title}
        </Text>
        {subtitle ? (
          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            adjustsFontSizeToFit
            minimumFontScale={0.85}
            style={s.rowSub}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
      {value ? (
        <Text
          numberOfLines={1}
          style={[s.rowValue, valueColor ? { color: valueColor } : null]}
        >
          {value}
        </Text>
      ) : null}
      {onPress ? (
        <View style={s.rowChevron}>
          <ChevronRight color={colors.textMuted} size={18} />
        </View>
      ) : null}
    </AnimatedPressable>
  );
}

export const ListRow = RowLink;

export function BottomBar({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <SafeAreaView edges={["bottom"]} style={[s.bottomBar, style]}>
      <View style={s.bottomBarInner}>{children}</View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  pressed: { opacity: 0.8 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm + 2,
    minHeight: sizes.listRow,
    paddingVertical: spacing.sm + 2,
  },
  rowDivider: {
    borderBottomColor: colors.borderSubtle,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowIcon: {
    width: sizes.avatar,
    height: sizes.avatar,
    borderRadius: radius.md,
    backgroundColor: colors.cardElevated,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  rowTitle: { color: colors.text, ...typography.bodyMedium },
  rowSub: { color: colors.textMuted, ...typography.caption, marginTop: 2 },
  rowValue: {
    color: colors.text,
    ...typography.bodyMedium,
    fontVariant: ["tabular-nums"],
    textAlign: "right",
    flexShrink: 0,
    marginLeft: spacing.xs,
  },
  rowChevron: {
    flexShrink: 0,
    justifyContent: "center",
    alignItems: "center",
  },
  bottomBar: {
    backgroundColor: "transparent",
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.sm,
  },
  bottomBarInner: {
    minHeight: sizes.tabBar,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.card,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.sm,
  },
});
