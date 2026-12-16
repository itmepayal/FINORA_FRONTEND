import { type ReactNode } from "react";
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import type { Href } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";

import { SairaText as Text } from "../SairaText";
import { DevGalleryBack } from "../navigation/DevGalleryBack";
import {
  colors,
  gradientDirections,
  gradients,
  radius,
  sizes,
  spacing,
  typography,
} from "../../theme";
import { safeBack } from "../../utils/navigation";
import { useScreenEntrance } from "../../hooks/useScreenEntrance";

export function ScreenBackground({
  children,
  style,
  glow = false,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  glow?: boolean;
}) {
  return (
    <View style={[s.background, style]}>
      <LinearGradient
        pointerEvents="none"
        colors={gradients.screenBg}
        {...gradientDirections.screenBg}
        style={StyleSheet.absoluteFill}
      />
      {glow ? (
        <View pointerEvents="none" style={s.emeraldGlow}>
          <Svg width="100%" height="100%">
            <Defs>
              <RadialGradient id="screenGlow" cx="50%" cy="50%" r="50%">
                <Stop
                  offset="0"
                  stopColor={colors.emeraldGlow}
                  stopOpacity={0.6}
                />
                <Stop
                  offset="1"
                  stopColor={colors.emeraldGlow}
                  stopOpacity={0}
                />
              </RadialGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#screenGlow)" />
          </Svg>
        </View>
      ) : null}
      {children}
    </View>
  );
}

export function Screen({
  children,
  scroll = true,
  refreshControl,
}: {
  children: ReactNode;
  scroll?: boolean;
  refreshControl?: React.ComponentProps<typeof ScrollView>["refreshControl"];
}) {
  const entranceStyle = useScreenEntrance();

  return (
    <ScreenBackground>
      <SafeAreaView style={s.safe} edges={["top"]}>
        {scroll ? (
          <KeyboardAvoidingView
            style={s.flex}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
          >
            <ScrollView
              contentContainerStyle={s.scrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              refreshControl={refreshControl}
            >
              <Animated.View style={[s.content, entranceStyle]}>
                <DevGalleryBack />
                {children}
              </Animated.View>
            </ScrollView>
          </KeyboardAvoidingView>
        ) : (
          <Animated.View style={[s.fixedContent, entranceStyle]}>
            <DevGalleryBack />
            {children}
          </Animated.View>
        )}
      </SafeAreaView>
    </ScreenBackground>
  );
}

export function BackButton({
  onPress,
  fallback = "/(tabs)",
}: {
  onPress?: () => void;
  fallback?: Href;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Go back"
      hitSlop={6}
      onPress={onPress ?? (() => safeBack(fallback))}
      style={({ pressed }) => [s.back, pressed && s.pressed]}
    >
      <ArrowLeft color={colors.text} size={20} />
    </Pressable>
  );
}

export function Title({
  title,
  subtitle,
  back = false,
  fallback = "/(tabs)",
  right,
}: {
  title: string;
  subtitle?: string;
  back?: boolean;
  fallback?: Href;
  right?: ReactNode;
}) {
  return (
    <View style={s.titleRow}>
      {back ? <BackButton fallback={fallback} /> : null}
      <View style={s.titleText}>
        <Text accessibilityRole="header" numberOfLines={1} style={s.title}>
          {title}
        </Text>
        {subtitle ? (
          <Text numberOfLines={2} style={s.subtitle}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
    </View>
  );
}

export const Header = Title;

const s = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  pressed: { opacity: 0.8 },
  background: { flex: 1, backgroundColor: colors.background },
  emeraldGlow: {
    position: "absolute",
    width: 320,
    height: 320,
    top: "10%",
    alignSelf: "center",
  },
  safe: { flex: 1, backgroundColor: "transparent" },
  scrollContent: { flexGrow: 1 },
  content: {
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxxl,
    gap: spacing.lg,
  },
  fixedContent: { flex: 1 },
  titleRow: {
    minHeight: sizes.header,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    marginBottom: spacing.xxs,
  },
  titleText: { flex: 1, minWidth: 0 },
  back: {
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    borderRadius: radius.xxl,
    backgroundColor: colors.cardNeutral,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { color: colors.text, ...typography.title },
  subtitle: {
    color: colors.textSecondary,
    ...typography.caption,
    marginTop: 2,
  },
});
