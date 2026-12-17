import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Action, Chip, FormInput } from "../../../components/ui";
import { Sheet, styles as shared } from "../../../components/shared/FeatureScreenShared";
import { CANCELLATION_REASON_PRESETS } from "../utils/billHelpers";
import { colors, spacing, typography } from "../../../theme";

type Props = {
  visible: boolean;
  billName: string;
  submitting: boolean;
  onConfirmCancel: (reason: string | null) => Promise<void>;
  onClose: () => void;
};

export function CancelSubscriptionSheet({
  visible,
  billName,
  submitting,
  onConfirmCancel,
  onClose,
}: Props) {
  const [selectedPreset, setSelectedPreset] = useState<string>("");
  const [customReason, setCustomReason] = useState<string>("");
  const [localError, setLocalError] = useState<string | null>(null);

  const resetAndClose = () => {
    setSelectedPreset("");
    setCustomReason("");
    setLocalError(null);
    onClose();
  };

  const effectiveReason = customReason.trim() || selectedPreset.trim() || null;

  const handleConfirm = async () => {
    if (submitting) return;
    if (effectiveReason && effectiveReason.length > 200) {
      setLocalError("Cancellation reason must be 200 characters or less.");
      return;
    }
    setLocalError(null);
    try {
      await onConfirmCancel(effectiveReason);
      setSelectedPreset("");
      setCustomReason("");
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : "Could not cancel subscription.",
      );
    }
  };

  return (
    <Sheet visible={visible} title={`Cancel ${billName}?`} onClose={resetAndClose}>
      <Text style={shared.caption}>
        Future billing cycles and reminders will stop. Your paid history will
        remain intact.
      </Text>

      <Text style={shared.fieldLabel}>Reason (optional)</Text>
      <View style={shared.pickerList}>
        {CANCELLATION_REASON_PRESETS.map((preset) => (
          <Chip
            key={preset}
            text={preset}
            active={selectedPreset === preset}
            onPress={() => {
              setSelectedPreset((curr) => (curr === preset ? "" : preset));
              setLocalError(null);
            }}
          />
        ))}
      </View>

      <FormInput
        label="Custom reason (optional, max 200 chars)"
        value={customReason}
        onChangeText={(text) => {
          setCustomReason(text);
          setLocalError(null);
        }}
        maxLength={200}
        placeholder="Tell us why you are cancelling..."
      />

      {localError ? <Text style={s.errorText}>{localError}</Text> : null}

      <View style={s.actions}>
        <Action
          title="Keep subscription"
          secondary
          disabled={submitting}
          onPress={resetAndClose}
          style={s.flex}
        />
        <Action
          title="Confirm cancel"
          destructive
          loading={submitting}
          disabled={submitting}
          onPress={() => void handleConfirm()}
          style={s.flex}
        />
      </View>
    </Sheet>
  );
}

const s = StyleSheet.create({
  errorText: { color: colors.expense, ...typography.caption },
  actions: { flexDirection: "row", gap: spacing.sm },
  flex: { flex: 1 },
});
