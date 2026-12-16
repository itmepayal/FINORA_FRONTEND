import { Pressable, ScrollView, TextInput, View } from "react-native";
import { router } from "expo-router";
import { ArrowUp, Lock, Receipt, Sparkles, Wallet } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { colors } from "../../../theme";
import { SUGGESTIONS } from "../assistantEngine";
import { footerStyles as styles } from "../assistantFooterStyles";

export function AssistantFooter({
  draft,
  onChangeDraft,
  onAsk,
  canSend,
}: {
  draft: string;
  onChangeDraft: (text: string) => void;
  onAsk: (value: string) => void;
  canSend: boolean;
}) {
  return (
    <View style={styles.footer}>
      <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {SUGGESTIONS.map((suggestion) => (
          <Pressable key={suggestion} accessibilityRole="button" onPress={() => onAsk(suggestion)} style={({ pressed }) => [styles.chip, pressed && styles.pressed]}>
            <Sparkles size={13} color={colors.primary} />
            <Text style={styles.chipText}>{suggestion}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <View style={styles.actions}>
        <Pressable accessibilityRole="button" onPress={() => router.push("/screens/budget-planner" as never)} style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
          <View style={styles.actionIcon}><Wallet size={16} color={colors.primary} /></View>
          <Text style={styles.actionText}>Budget banao</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.push("/screens/bills" as never)} style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
          <View style={styles.actionIcon}><Receipt size={16} color={colors.primary} /></View>
          <Text style={styles.actionText}>Bills dikhao</Text>
        </Pressable>
      </View>
      <View style={styles.composer}>
        <TextInput
          accessibilityLabel="Ask Finora AI"
          value={draft}
          onChangeText={onChangeDraft}
          onSubmitEditing={() => onAsk(draft)}
          returnKeyType="send"
          submitBehavior="submit"
          placeholder="Sawaal likhein"
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.primary}
          maxLength={300}
          style={styles.input}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Send question"
          accessibilityState={{ disabled: !canSend }}
          disabled={!canSend}
          hitSlop={4}
          onPress={() => onAsk(draft)}
          style={({ pressed }) => [styles.send, !canSend && styles.sendDisabled, pressed && styles.pressed]}
        >
          <ArrowUp size={20} color={colors.onPrimary} />
        </Pressable>
      </View>
      <View style={styles.disclaimer}>
        <Lock size={11} color={colors.textMuted} />
        <Text style={styles.disclaimerText}>Jawab aapke app ke data se bante hain. Ye financial advice nahi hai.</Text>
      </View>
    </View>
  );
}
