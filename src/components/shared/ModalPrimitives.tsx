import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import type { ReactNode } from "react";
import { X } from "lucide-react-native";
import { SairaText as Text } from "../SairaText";
import { colors, radius, sizes, spacing, typography } from "../../theme";
import { AnimatedPressable } from "../animations/AnimatedPressable";

export function IconButton({ label, onPress, children, destructive = false }: { label: string; onPress: () => void; children: ReactNode; destructive?: boolean }) {
  return <AnimatedPressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={8} style={({ pressed }) => [styles.iconButton, destructive && styles.iconButtonDanger, pressed && styles.pressed]}>{children}</AnimatedPressable>;
}

export function Sheet({ visible, title, onClose, children }: { visible: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const close = () => { Keyboard.dismiss(); onClose(); };
  const dismissKeyboardOrClose = () => { if (Keyboard.isVisible()) Keyboard.dismiss(); else close(); };
  return <Modal transparent visible={visible} animationType="slide" onRequestClose={dismissKeyboardOrClose}>
    <View style={styles.scrim}>
      <Pressable accessibilityRole="button" accessibilityLabel="Dismiss keyboard or close form" accessibilityHint="Closes the keyboard first when it is open" style={StyleSheet.absoluteFill} onPress={dismissKeyboardOrClose}/>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.sheetKeyboard}>
        <View accessibilityViewIsModal style={[styles.sheet, { paddingBottom: Math.max(spacing.lg, insets.bottom) }]}>
          <View style={styles.sheetHeading}><Text accessibilityRole="header" style={styles.sheetTitle}>{title}</Text><IconButton label="Close" onPress={close}><X size={20} color={colors.textSecondary}/></IconButton></View>
          <ScrollView keyboardShouldPersistTaps="handled" scrollsChildToFocus={Platform.OS === "android"} showsVerticalScrollIndicator={false} contentContainerStyle={styles.sheetContent}>{children}</ScrollView>
        </View>
      </KeyboardAvoidingView>
    </View>
  </Modal>;
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.78 },
  iconButton: { minWidth: sizes.touchTarget, minHeight: sizes.touchTarget, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.borderSubtle, backgroundColor: colors.cardNeutral, alignItems: "center", justifyContent: "center" },
  iconButtonDanger: { backgroundColor: colors.expenseCard },
  scrim: { flex: 1, justifyContent: "flex-end", backgroundColor: colors.sheetOverlay },
  sheetKeyboard: { maxHeight: "92%" },
  sheet: { maxHeight: "100%", backgroundColor: colors.bottomSheet, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: spacing.lg, gap: spacing.md },
  sheetHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sheetTitle: { color: colors.text, ...typography.heading },
  sheetContent: { gap: spacing.md, paddingBottom: spacing.xl },
});
