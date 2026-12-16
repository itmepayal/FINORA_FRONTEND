import { Modal, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Lock, X } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Action } from "../../../components/ui";
import { usePalette } from "../../../theme/usePalette";
import { colors, spacing } from "../../../theme";
import type { PremiumFeature } from "../catalog";
import { sheetUi as ui } from "../premiumSheetStyles";

export function PremiumFeatureModal({
  feature,
  hasPremiumAccess,
  onClose,
  onOpenTool,
}: {
  feature: PremiumFeature | null;
  hasPremiumAccess: boolean;
  onClose: () => void;
  onOpenTool: (route: string) => void;
}) {
  const insets = useSafeAreaInsets();
  const palette = usePalette();

  return (
    <Modal visible={feature !== null} transparent animationType="slide" onRequestClose={onClose}>
      <View style={ui.modal}>
        <Pressable accessibilityLabel="Close details" style={ui.backdrop} onPress={onClose} />
        <View style={[ui.sheet, { paddingBottom: Math.max(spacing.xl, insets.bottom) }]} accessibilityViewIsModal>
          <View style={ui.handle} />
          {feature ? (
            <>
              <View style={ui.sheetHeader}>
                <View style={ui.sheetIcon}>
                  <feature.icon size={22} color={palette.colors.primary} />
                </View>
                <View style={ui.sheetHeaderText}>
                  <Text style={ui.sheetEyebrow}>PREMIUM FEATURE</Text>
                  <Text style={ui.sheetTitle} numberOfLines={2}>{feature.name}</Text>
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel="Close" hitSlop={8} onPress={onClose} style={({ pressed }) => [ui.close, pressed && ui.pressed]}>
                  <X size={18} color={colors.text} />
                </Pressable>
              </View>
              <ScrollView style={ui.sheetScroll} contentContainerStyle={ui.sheetContent} showsVerticalScrollIndicator={false}>
                <Text style={ui.body}>{feature.description}</Text>
                {[["What it does", feature.capabilities], ["Why it helps", feature.benefit], ["How it works", feature.howItWorks]].map(([label, text]) => (
                  <View key={label} style={ui.detail}>
                    <Text style={ui.detailLabel}>{label}</Text>
                    <Text style={ui.detailText}>{text}</Text>
                  </View>
                ))}
              </ScrollView>
              {hasPremiumAccess ? (
                <Action title="Open tool" onPress={() => onOpenTool(feature.route)} />
              ) : (
                <View style={ui.lockedNote}>
                  <Lock size={14} color={palette.colors.textMuted} />
                  <Text style={ui.lockedText}>Subscribe to unlock this tool</Text>
                </View>
              )}
            </>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}
