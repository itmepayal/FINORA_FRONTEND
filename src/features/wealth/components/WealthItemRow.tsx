import { Pressable, View } from "react-native";
import { Pencil, Trash2 } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { dateLabel, IconButton, styles } from "../../../components/shared/FeatureScreenShared";
import { colors } from "../../../theme";

export function WealthItemRow({
  name,
  subtitle,
  amountText,
  amountColor,
  actionLabel,
  onAction,
  onEdit,
  onRemove,
}: {
  name: string;
  subtitle: string;
  amountText: string;
  amountColor?: string;
  actionLabel?: string;
  onAction?: () => void;
  onEdit: () => void;
  onRemove: () => void;
}) {
  return (
    <View style={styles.rowBetween}>
      <View style={{ flex: 1 }}>
        <Text style={styles.cardTitle}>{name}</Text>
        <Text style={styles.caption}>{subtitle}</Text>
      </View>
      <Text style={[styles.billAmount, amountColor ? { color: amountColor } : null]}>
        {amountText}
      </Text>
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${actionLabel} ${name}`}
          onPress={onAction}
          style={{
            paddingHorizontal: 8,
            paddingVertical: 4,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: colors.primary,
          }}
        >
          <Text style={{ color: colors.primary, fontSize: 11, fontWeight: "600" }}>
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
      <IconButton label={`Edit ${name}`} onPress={onEdit}>
        <Pencil size={15} color={colors.textSecondary} />
      </IconButton>
      <IconButton label={`Remove ${name}`} destructive onPress={onRemove}>
        <Trash2 size={15} color={colors.expense} />
      </IconButton>
    </View>
  );
}

export { dateLabel };
