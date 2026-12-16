import type { ReactNode } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { CheckCircle2, Info, TriangleAlert } from "lucide-react-native";
import { SairaText as Text } from "../SairaText";
import { Card } from "../ui";
import { colors, radius, spacing, typography } from "../../theme";

export type AlertVariant = "info" | "success" | "warning" | "error";

const ALERT_STYLES: Record<AlertVariant, { color: string; Icon: typeof Info }> =
  {
    info: { color: colors.info, Icon: Info },
    success: { color: colors.success, Icon: CheckCircle2 },
    warning: { color: colors.warning, Icon: TriangleAlert },
    error: { color: colors.expense, Icon: TriangleAlert },
  };

export interface InlineAlertProps {
  title?: string;
  message: string;
  variant?: AlertVariant;
  action?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function InlineAlert({
  title,
  message,
  variant = "info",
  action,
  style,
}: InlineAlertProps) {
  const { color, Icon } = ALERT_STYLES[variant];
  return (
    <View
      accessibilityRole="alert"
      style={[styles.alert, { borderColor: color }, style]}
    >
      <Icon size={18} color={color} style={styles.alertIcon} />
      <View style={styles.alertBody}>
        {title ? (
          <Text style={[styles.alertTitle, { color }]}>{title}</Text>
        ) : null}
        <Text style={styles.alertMessage}>{message}</Text>
        {action}
      </View>
    </View>
  );
}

export function SuccessState({
  title,
  detail,
  action,
}: {
  title: string;
  detail: string;
  action?: ReactNode;
}) {
  return (
    <Card style={styles.stateCard}>
      <CheckCircle2 size={28} color={colors.success} />
      <Text style={[styles.stateTitle, { color: colors.success }]}>
        {title}
      </Text>
      <Text style={styles.stateDetail}>{detail}</Text>
      {action}
    </Card>
  );
}

export function WarningState({
  title,
  detail,
  action,
}: {
  title: string;
  detail: string;
  action?: ReactNode;
}) {
  return (
    <Card style={styles.stateCard}>
      <TriangleAlert size={28} color={colors.warning} />
      <Text style={[styles.stateTitle, { color: colors.warning }]}>
        {title}
      </Text>
      <Text style={styles.stateDetail}>{detail}</Text>
      {action}
    </Card>
  );
}

export function AppLoader({ label }: { label?: string }) {
  return (
    <View style={styles.loaderWrap} accessibilityRole="progressbar">
      <ActivityIndicator size="small" color={colors.primary} />
      {label ? <Text style={styles.loaderLabel}>{label}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  alert: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.cardElevated,
    borderWidth: 1,
  },
  alertIcon: {
    marginTop: 2,
  },
  alertBody: {
    flex: 1,
    gap: spacing.xs,
  },
  alertTitle: {
    ...typography.label,
  },
  alertMessage: {
    color: colors.textSecondary,
    ...typography.bodySmall,
  },
  stateCard: {
    alignItems: "center",
    paddingVertical: spacing.xl,
  },
  stateTitle: {
    textAlign: "center",
    ...typography.heading,
  },
  stateDetail: {
    color: colors.textSecondary,
    textAlign: "center",
    ...typography.body,
  },
  loaderWrap: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  loaderLabel: {
    color: colors.textSecondary,
    ...typography.bodySmall,
  },
});
