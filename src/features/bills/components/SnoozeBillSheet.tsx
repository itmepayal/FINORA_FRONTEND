import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Action, Chip, FormInput } from "../../../components/ui";
import { Sheet, dateLabel, styles as shared } from "../../../components/shared/FeatureScreenShared";
import { SNOOZE_QUICK_DAYS, parseSnoozeDaysInput } from "../utils/billHelpers";
import { colors, spacing, typography } from "../../../theme";

type Props = {
  visible: boolean;
  billName: string;
  currentSnoozedUntil?: string | null;
  submitting: boolean;
  onConfirmSnooze: (snoozeDays: number) => Promise<void>;
  onClose: () => void;
};

export function SnoozeBillSheet({
  visible,
  billName,
  currentSnoozedUntil,
  submitting,
  onConfirmSnooze,
  onClose,
}: Props) {
  const [daysInput, setDaysInput] = useState("1");
  const [localError, setLocalError] = useState<string | null>(null);
  const [baseTimeMs, setBaseTimeMs] = useState(() => Date.now());

  const resetAndClose = () => {
    setDaysInput("1");
    setLocalError(null);
    onClose();
  };

  const parsedDays = parseSnoozeDaysInput(daysInput);
  const previewDate = parsedDays
    ? new Date(baseTimeMs + parsedDays * 86400000).toISOString()
    : null;

  const handleConfirm = async () => {
    if (submitting) return;
    if (!parsedDays) {
      setLocalError("Enter a whole number of days from 1 to 30.");
      return;
    }
    setLocalError(null);
    try {
      await onConfirmSnooze(parsedDays);
      setDaysInput("1");
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : "Could not snooze reminder.",
      );
    }
  };

  return (
    <Sheet visible={visible} title={`Snooze ${billName}`} onClose={resetAndClose}>
      <Text style={shared.caption}>
        Pause reminders for 1–30 days. Reminders will automatically resume once
        the snooze expires.
      </Text>

      {currentSnoozedUntil ? (
        <Text style={[shared.caption, { color: colors.warning }]}>
          Currently snoozed until {dateLabel(currentSnoozedUntil)}
        </Text>
      ) : null}

      <Text style={shared.fieldLabel}>Quick duration</Text>
      <View style={shared.pickerList}>
        {SNOOZE_QUICK_DAYS.map((d) => (
          <Chip
            key={d}
            text={`${d} ${d === 1 ? "day" : "days"}`}
            active={parsedDays === d}
            onPress={() => {
              setDaysInput(String(d));
              setBaseTimeMs(Date.now());
              setLocalError(null);
            }}
          />
        ))}
      </View>

      <FormInput
        label="Custom days (1–30)"
        value={daysInput}
        onChangeText={(text) => {
          setDaysInput(text);
          setBaseTimeMs(Date.now());
          setLocalError(null);
        }}
        keyboardType="number-pad"
        placeholder="1"
      />

      {previewDate ? (
        <Text style={shared.caption}>
          Snooze until {dateLabel(previewDate)}
        </Text>
      ) : null}

      {localError ? <Text style={s.errorText}>{localError}</Text> : null}

      <View style={s.actions}>
        <Action
          title="Cancel"
          secondary
          disabled={submitting}
          onPress={resetAndClose}
          style={s.flex}
        />
        <Action
          title={parsedDays ? `Snooze ${parsedDays}d` : "Snooze"}
          loading={submitting}
          disabled={submitting || !parsedDays}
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
