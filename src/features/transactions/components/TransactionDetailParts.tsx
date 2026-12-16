import type { ReactNode } from "react";
import { View } from "react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Card } from "../../../components/ui";
import { styles as shared } from "../../../components/shared/FeatureScreenShared";
import { transactionDetailStyles as styles } from "../transactionDetailStyles";

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatDateParts(value?: string) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return { day: "Date unavailable", time: "—" };
  const hour = date.getHours();
  const minute = String(date.getMinutes()).padStart(2, "0");
  return {
    day: `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`,
    time: `${hour % 12 || 12}:${minute} ${hour < 12 ? "am" : "pm"}`,
  };
}

export function shortId(value: string) {
  return `#${value.slice(-8).toUpperCase()}`;
}

export function DetailRow({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <View style={[styles.row, styles.rowDivider]}>
      <View style={styles.rowIcon}>{icon}</View>
      <View style={styles.rowBody}>
        <Text style={shared.caption}>{label}</Text>
        <Text style={shared.cardTitle}>{value}</Text>
      </View>
    </View>
  );
}

export function TransactionDetailSkeleton() {
  return (
    <>
      <Card style={styles.loadingCard}>
        <View style={styles.skeletonIcon} />
        <View style={styles.skeletonTitle} />
        <View style={styles.skeletonAmount} />
        <View style={styles.skeletonMeta} />
      </Card>
      <Card style={styles.loadingDetails}>
        <View style={styles.skeletonRow} />
        <View style={styles.skeletonRow} />
        <View style={styles.skeletonRow} />
      </Card>
    </>
  );
}
