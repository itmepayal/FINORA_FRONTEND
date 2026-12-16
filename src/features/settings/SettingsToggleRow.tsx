import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { ChevronRight } from "lucide-react-native";
import { SairaText as Text } from "../../components/SairaText";
import { styles } from "../../components/shared/ManagementScreenShared";
import { colors } from "../../theme";

export function SettingsToggleRow({
  title,
  subtitle,
  icon,
  isSwitch = false,
  checked = false,
  last = false,
  onPress,
}: {
  title: string;
  subtitle: string;
  icon: ReactNode;
  isSwitch?: boolean;
  checked?: boolean;
  last?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole={isSwitch ? "switch" : "button"}
      accessibilityLabel={title}
      accessibilityHint={isSwitch ? subtitle : `Opens ${title} settings`}
      accessibilityState={isSwitch ? { checked } : undefined}
      onPress={onPress}
      style={[styles.settingRow, last && { borderBottomWidth: 0 }]}
    >
      <View style={styles.eventIcon}>{icon}</View>
      <View style={{ flex: 1 }}>
        <Text style={styles.bodyMedium}>{title}</Text>
        <Text style={styles.muted}>{subtitle}</Text>
      </View>
      {isSwitch ? (
        <View style={[styles.toggle, checked && styles.toggleOn]}>
          <View style={[styles.toggleKnob, checked && styles.toggleKnobOn]} />
        </View>
      ) : (
        <ChevronRight size={18} color={colors.textMuted} />
      )}
    </Pressable>
  );
}
