import { View } from "react-native";
import { router } from "expo-router";
import { MessageSquare, ShieldCheck } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Action, Screen } from "../../../components/ui";
import { colors } from "../../../theme";
import { Header, IconBadge, InfoNote, open } from "../aiShared";
import { styles } from "../aiStyles";

export function BankSmsImportScreen() {
  return (
    <Screen>
      <Header title="Bank SMS import" />
      <View style={styles.centerBlock}>
        <IconBadge icon={<MessageSquare size={32} color={colors.primary} />} size={84} />
        <Text style={styles.alertTitle}>SMS import isn’t available</Text>
        <Text style={styles.mutedCenter}>
          This app has no SMS-reading integration. Your messages have not been accessed, and no transactions were imported.
        </Text>
      </View>
      <InfoNote
        icon={<ShieldCheck size={18} color={colors.primary} />}
        text="No permission is requested. OTPs, passwords, and personal messages are not read or stored."
      />
      <Action title="Open transactions" onPress={() => open("/(tabs)/activity")} />
      <Action title="Abhi nahi" secondary onPress={() => router.back()} />
    </Screen>
  );
}
