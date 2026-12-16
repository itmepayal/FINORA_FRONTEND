import { View } from "react-native";
import { Mic, ShieldCheck } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Action, Screen } from "../../../components/ui";
import { colors } from "../../../theme";
import { Header, InfoNote, open, Pill } from "../aiShared";
import { styles } from "../aiStyles";

export function VoiceExpenseScreen() {
  return (
    <Screen>
      <Header title="Bolkar jodein" />
      <View style={styles.centerBlock}>
        <View style={styles.voiceOuter}>
          <View style={styles.voiceMiddle}>
            <View style={styles.voiceMark}>
              <Mic size={38} color={colors.onPrimary} />
            </View>
          </View>
        </View>
        <Pill text="Coming soon" tone="warning" />
        <Text style={styles.mutedCenter}>Voice expense entry is not available in this build.</Text>
      </View>
      <InfoNote
        icon={<ShieldCheck size={18} color={colors.primary} />}
        text="No audio will be recorded. Speech recognition isn’t connected, so add the expense with the existing form instead."
      />
      <Action title="Add expense manually" onPress={() => open("/add-transaction")} />
    </Screen>
  );
}
