import { StyleSheet, View } from "react-native";
import { CheckCircle2 } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Card, PrimaryButton } from "../../../components/ui/index";
import { colors, radius, spacing, typography } from "../../../theme";

interface AuthSuccessStateProps {
  title: string;
  message: string;
  actionLabel: string;
  onAction: () => void;
}

export function AuthSuccessState({ title, message, actionLabel, onAction }: AuthSuccessStateProps) {
  return (
    <View style={styles.container}>
      <Card style={styles.card}>
        <View style={styles.iconWrap}>
          <CheckCircle2 size={28} color={colors.primary} />
        </View>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.message}>{message}</Text>
      </Card>
      <PrimaryButton title={actionLabel} onPress={onAction} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.lg },
  card: { alignItems: "center", paddingVertical: spacing.xl, gap: spacing.sm },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
  },
  title: { color: colors.text, ...typography.heading4, textAlign: "center" },
  message: { color: colors.textSecondary, ...typography.body, textAlign: "center" },
});
