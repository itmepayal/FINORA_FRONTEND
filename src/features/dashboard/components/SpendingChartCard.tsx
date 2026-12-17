import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { SairaText as Text } from "../../../components/SairaText";
import { Card, EmptyState, LineChart } from "../../../components/ui/index";
import { RANGE_LABELS, RANGES, type Range } from "../dashboardUtils";
import { styles } from "../dashboardParts";

interface SpendingChartCardProps {
  range: Range;
  onRangeChange: (range: Range) => void;
  series: { values: number[]; start: string; end: string };
  rangeTotalFormatted: string;
}

export function SpendingChartCard({
  range,
  onRangeChange,
  series,
  rangeTotalFormatted,
}: SpendingChartCardProps) {
  return (
    <Card style={styles.chartCard}>
      <View style={styles.row}>
        <View style={styles.flex}>
          <Text style={styles.sectionTitle}>Spending</Text>
          <Text style={styles.subtle}>
            {RANGE_LABELS[range]} · {rangeTotalFormatted}
          </Text>
        </View>
        <Pressable
          accessibilityRole="link"
          hitSlop={10}
          onPress={() => router.push("/(tabs)/insights" as never)}
        >
          <Text style={styles.link}>Insights</Text>
        </Pressable>
      </View>
      <View style={styles.chartWrap}>
        {series.values.filter((v) => v > 0).length < 2 ? (
          <EmptyState
            title="Not enough data yet"
            detail="Add expenses across multiple days to see your spending trend."
          />
        ) : (
          <>
            <View pointerEvents="none" style={styles.gridLines}>
              <View style={styles.gridLine} />
              <View style={styles.gridLine} />
              <View style={styles.gridLine} />
            </View>
            <LineChart values={series.values} height={112} />
          </>
        )}
      </View>
      <View style={styles.row}>
        <Text style={styles.axisLabel}>{series.start}</Text>
        <Text style={styles.axisLabel}>{series.end}</Text>
      </View>
      <View style={styles.segment}>
        {RANGES.map((item) => {
          const active = range === item;
          return (
            <Pressable
              key={item}
              accessibilityRole="button"
              accessibilityLabel={RANGE_LABELS[item]}
              accessibilityState={{ selected: active }}
              onPress={() => onRangeChange(item)}
              style={[styles.segmentItem, active && styles.segmentActive]}
            >
              <Text
                style={[
                  styles.segmentText,
                  active && styles.segmentTextActive,
                ]}
              >
                {item}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </Card>
  );
}
