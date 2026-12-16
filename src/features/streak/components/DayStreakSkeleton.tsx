import { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Card } from "../../../components/ui";
import { useReducedMotion } from "../../../hooks/useReducedMotion";
import { colors, gradients, radius, sizes, spacing } from "../../../theme";
import { styles as dashStyles } from "../../dashboard/dashboardParts";

const WEEK_SLOTS = [0, 1, 2, 3, 4, 5, 6] as const;
const MILESTONE_SLOTS = [0, 1, 2, 3, 4, 5] as const;

export function DayStreakSkeleton() {
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const pulse = useRef(new Animated.Value(reducedMotion ? 0.65 : 0.45)).current;

  useEffect(() => {
    if (reducedMotion) {
      pulse.setValue(0.65);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.9,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.45,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, reducedMotion]);

  const pulseStyle = { opacity: pulse };

  return (
    <>
      <Card gradient={gradients.balanceCard} style={dashStyles.balanceCard}>
        <View style={dashStyles.row}>
          <Animated.View style={[s.lineSm, { width: 96 }, pulseStyle]} />
          <Animated.View style={[s.lineSm, { width: 108 }, pulseStyle]} />
        </View>

        <Animated.View style={[s.heroNumber, pulseStyle]} />

        <View style={dashStyles.divider} />

        <View style={dashStyles.row}>
          <Animated.View style={[s.lineSm, { width: 92 }, pulseStyle]} />
          <Animated.View style={[s.lineMd, { width: 56 }, pulseStyle]} />
        </View>
      </Card>

      <View style={dashStyles.summaryRow}>
        {[0, 1].map((col) => (
          <Card key={col} style={s.summaryCard}>
            <View style={s.summaryTop}>
              <Animated.View style={[s.summaryIcon, pulseStyle]} />
              <Animated.View style={[s.lineXs, { width: 78 }, pulseStyle]} />
            </View>
            <Animated.View style={[s.summaryVal, pulseStyle]} />
          </Card>
        ))}
      </View>

      <Card style={dashStyles.chartCard}>
        <View style={dashStyles.row}>
          <View style={s.calHead}>
            <Animated.View style={[s.lineMd, { width: 124 }, pulseStyle]} />
            <Animated.View style={[s.lineXs, { width: 108 }, pulseStyle]} />
          </View>
        </View>

        <View style={s.weekRow}>
          {WEEK_SLOTS.map((slot) => (
            <View key={slot} style={s.weekCol}>
              <Animated.View style={[s.dayLabel, pulseStyle]} />
              <Animated.View style={[s.weekCell, pulseStyle]} />
            </View>
          ))}
        </View>

        <View style={s.legendRow}>
          {[56, 48, 44].map((w, idx) => (
            <View key={idx} style={s.legendItem}>
              <Animated.View style={[s.legendDot, pulseStyle]} />
              <Animated.View style={[s.lineXs, { width: w }, pulseStyle]} />
            </View>
          ))}
        </View>

        <Animated.View style={[s.segmentBox, pulseStyle]} />
      </Card>

      <Animated.View style={[s.sectionHeading, pulseStyle]} />

      <Card style={s.milestoneCard}>
        {MILESTONE_SLOTS.map((slot, idx, arr) => (
          <View
            key={slot}
            style={[
              s.milestoneRow,
              idx === arr.length - 1 && {
                borderBottomWidth: 0,
                paddingBottom: 0,
              },
            ]}
          >
            <View style={dashStyles.row}>
              <View style={s.milestoneLabelRow}>
                <Animated.View style={[s.awardIcon, pulseStyle]} />
                <Animated.View style={[s.lineMd, { width: 94 }, pulseStyle]} />
              </View>
              <Animated.View style={[s.lineSm, { width: 48 }, pulseStyle]} />
            </View>
            <Animated.View style={[s.progressBar, pulseStyle]} />
          </View>
        ))}
      </Card>

      <View style={{ paddingBottom: Math.max(insets.bottom, spacing.md) }}>
        <Animated.View style={[s.actionButton, pulseStyle]} />
      </View>
    </>
  );
}

const s = StyleSheet.create({
  lineXs: {
    height: 11,
    borderRadius: radius.xs,
    backgroundColor: colors.cardElevated,
  },
  lineSm: {
    height: 13,
    borderRadius: radius.xs,
    backgroundColor: colors.cardElevated,
  },
  lineMd: {
    height: 15,
    borderRadius: radius.xs,
    backgroundColor: colors.cardElevated,
  },
  heroNumber: {
    width: 132,
    height: 34,
    borderRadius: radius.sm,
    backgroundColor: colors.cardElevated,
  },
  summaryCard: {
    flex: 1,
    padding: spacing.md,
    gap: spacing.xs,
  },
  summaryTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  summaryIcon: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.cardElevated,
  },
  summaryVal: {
    width: 44,
    height: 22,
    borderRadius: radius.xs,
    backgroundColor: colors.cardElevated,
  },
  calHead: {
    gap: 6,
  },
  weekRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: spacing.xs,
  },
  weekCol: {
    flex: 1,
    alignItems: "center",
    gap: spacing.xs,
  },
  dayLabel: {
    width: 20,
    height: 11,
    borderRadius: radius.xs,
    backgroundColor: colors.cardElevated,
  },
  weekCell: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.cardElevated,
  },
  legendRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.lg,
    paddingTop: spacing.xs,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.cardElevated,
  },
  segmentBox: {
    height: 38,
    borderRadius: radius.lg,
    backgroundColor: colors.cardElevated,
  },
  sectionHeading: {
    width: 84,
    height: 16,
    borderRadius: radius.xs,
    backgroundColor: colors.cardElevated,
  },
  milestoneCard: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  milestoneRow: {
    gap: spacing.xs,
    paddingBottom: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderSubtle,
  },
  milestoneLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  awardIcon: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.cardElevated,
  },
  progressBar: {
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.cardElevated,
  },
  actionButton: {
    height: sizes.button,
    borderRadius: radius.lg,
    backgroundColor: colors.cardElevated,
  },
});
