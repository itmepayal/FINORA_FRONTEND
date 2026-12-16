import { SairaText as Text } from "../SairaText";
import { Pressable, StyleSheet, View } from "react-native";
import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { Card } from "../ui";
import { colors, fontFamily, spacing } from "../../theme";
import { IconButton, monthName } from "./ManagementScreenShared";

const WEEK_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export type FinancialCalendarMarker = {
  id: string;
  color: string;
  label?: string;
};

type FinancialCalendarProps = {
  month: Date;
  selectedDate: string;
  today: string;
  markers?: ReadonlyMap<string, readonly FinancialCalendarMarker[]>;
  onSelectDate: (date: string) => void;
  onToday: () => void;
  onMonthChange: (delta: number) => void;
};

export function calendarDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function FinancialCalendar({
  month,
  selectedDate,
  today,
  markers,
  onSelectDate,
  onToday,
  onMonthChange,
}: FinancialCalendarProps) {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const firstOffset = (new Date(year, monthIndex, 1).getDay() + 6) % 7;
  const dayCount = new Date(year, monthIndex + 1, 0).getDate();

  return (
    <Card style={styles.calendarCard}>
      <View style={styles.monthHead}>
        <IconButton label="Previous month" onPress={() => onMonthChange(-1)}>
          <ChevronLeft size={19} color={colors.text} />
        </IconButton>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go to today"
          onPress={onToday}
          style={styles.monthTitle}
        >
          <Text style={styles.sectionTitle}>{monthName(month)}</Text>
          <Text style={styles.todayLink}>Today</Text>
        </Pressable>
        <IconButton label="Next month" onPress={() => onMonthChange(1)}>
          <ChevronRight size={19} color={colors.text} />
        </IconButton>
      </View>

      <View style={styles.grid}>
        {WEEK_DAYS.map((day) => (
          <View key={day} style={styles.weekCell}>
            <Text style={styles.weekDay}>{day}</Text>
          </View>
        ))}
        {Array.from({ length: firstOffset }, (_, index) => (
          <View key={`blank-${index}`} style={styles.dayCell} />
        ))}
        {Array.from({ length: dayCount }, (_, index) => {
          const day = index + 1;
          const date = new Date(year, monthIndex, day);
          const dateKey = calendarDateKey(date);
          const active = selectedDate === dateKey;
          const dayMarkers = markers?.get(dateKey) ?? [];
          const markerDescription = dayMarkers
            .map((marker) => marker.label)
            .filter(Boolean)
            .join(" and ");
          return (
            <Pressable
              key={dateKey}
              accessibilityRole="button"
              accessibilityLabel={`${day} ${monthName(month)}, ${markerDescription || `${dayMarkers.length} events`}`}
              accessibilityState={{ selected: active }}
              onPress={() => onSelectDate(dateKey)}
              style={styles.dayCell}
            >
              <View
                style={[
                  styles.dayCircle,
                  dateKey === today && styles.todayCircle,
                  active && styles.selectedCircle,
                ]}
              >
                <Text
                  style={[styles.dayText, active && { color: colors.onPrimary }]}
                >
                  {day}
                </Text>
              </View>
              <View style={styles.dotRow}>
                {dayMarkers.slice(0, 3).map((marker) => (
                  <View
                    key={marker.id}
                    style={[styles.dot, { backgroundColor: marker.color }]}
                  />
                ))}
              </View>
            </Pressable>
          );
        })}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  calendarCard: { padding: spacing.xs, gap: 8 },
  monthHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  monthTitle: { alignItems: "center" },
  sectionTitle: {
    color: colors.text,
    fontFamily: fontFamily.semiBold,
    fontSize: 17,
  },
  todayLink: {
    color: colors.primary,
    fontFamily: fontFamily.medium,
    fontSize: 11,
  },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  weekCell: { width: "14.28%", alignItems: "center", paddingVertical: 6 },
  weekDay: {
    color: colors.textMuted,
    fontFamily: fontFamily.medium,
    fontSize: 11,
  },
  dayCell: {
    width: "14.28%",
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  dayCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
  },
  todayCircle: { borderColor: colors.primary },
  selectedCircle: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  dayText: { color: colors.text, fontFamily: fontFamily.medium, fontSize: 13 },
  dotRow: { flexDirection: "row", gap: 3, height: 5 },
  dot: { width: 5, height: 5, borderRadius: 3 },
});
