import { useState } from "react";
import { StyleSheet, View } from "react-native";
import Svg, {
  Circle,
  Defs,
  LinearGradient as SvgGradient,
  Path,
  Rect,
  Stop,
} from "react-native-svg";

import { colors } from "../../theme";

export function DonutChart({
  values,
  size = 150,
  stroke = 18,
}: {
  values: number[];
  size?: number;
  stroke?: number;
}) {
  const safeValues = values.map((value) =>
    Number.isFinite(value) ? Math.max(0, value) : 0,
  );
  const total = safeValues.reduce((sum, value) => sum + value, 0) || 1;
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const center = size / 2;
  const visibleCount = safeValues.filter((value) => value > 0).length;
  const gap = visibleCount > 1 ? 3 : 0;

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Circle
        cx={center}
        cy={center}
        r={r}
        fill="none"
        stroke={colors.cardElevated}
        strokeWidth={stroke}
      />
      {safeValues.map((value, index) => {
        if (value === 0) return null;
        const length = (circumference * value) / total;
        const offset = safeValues
          .slice(0, index)
          .reduce((sum, item) => sum + (circumference * item) / total, 0);
        const visible = Math.max(0, length - gap);
        return (
          <Circle
            key={index}
            cx={center}
            cy={center}
            r={r}
            fill="none"
            stroke={colors.chart[index % colors.chart.length]}
            strokeWidth={stroke}
            strokeLinecap="butt"
            strokeDasharray={`${visible} ${circumference - visible}`}
            strokeDashoffset={-offset}
            rotation={-90}
            origin={`${center}, ${center}`}
          />
        );
      })}
    </Svg>
  );
}

export function BarChart({
  values,
  height = 104,
}: {
  values: number[];
  height?: number;
}) {
  const safeValues = values.map((value) =>
    Number.isFinite(value) ? Math.max(0, value) : 0,
  );
  const max = Math.max(...safeValues, 1);
  const highest = safeValues.some((value) => value > 0)
    ? safeValues.indexOf(Math.max(...safeValues))
    : -1;

  return (
    <View style={[s.barChart, { height }]}>
      {safeValues.map((value, index) => (
        <View
          key={index}
          style={[
            s.bar,
            {
              height: `${Math.max(6, (value / max) * 100)}%`,
              backgroundColor:
                index === highest ? colors.primary : colors.border,
            },
          ]}
        />
      ))}
    </View>
  );
}

let lineChartCounter = 0;

export function LineChart({
  values,
  height = 100,
}: {
  values: number[];
  height?: number;
}) {
  const [width, setWidth] = useState(0);
  const [gradientId] = useState(() => `lineChartFill${++lineChartCounter}`);

  const safeValues = values.map((value) => (Number.isFinite(value) ? value : 0));
  if (safeValues.length === 0) return <View style={{ height }} />;

  const series =
    safeValues.length === 1 ? [safeValues[0], safeValues[0]] : safeValues;
  const max = Math.max(...series, 1);
  const min = Math.min(...series, 0);
  const padding = 4;
  const step = width / (series.length - 1);
  const points = series.map((value, i) => ({
    x: i * step,
    y:
      height -
      padding -
      ((value - min) / (max - min || 1)) * (height - padding * 2),
  }));
  const line = points.map((p) => `${p.x},${p.y}`).join(" L ");
  const last = points[points.length - 1];

  return (
    <View
      style={{ height, width: "100%" }}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      {width > 0 ? (
        <Svg width={width} height={height}>
          <Defs>
            <SvgGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.primary} stopOpacity={0.3} />
              <Stop offset="1" stopColor={colors.primary} stopOpacity={0} />
            </SvgGradient>
          </Defs>
          <Path
            d={`M ${line} L ${width},${height} L 0,${height} Z`}
            fill={`url(#${gradientId})`}
          />
          <Path
            d={`M ${line}`}
            fill="none"
            stroke={colors.primary}
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <Rect x={0} y={height - 1} width={width} height={1} fill={colors.border} />
          <Circle
            cx={Math.min(last.x, width - 4)}
            cy={last.y}
            r={4}
            fill={colors.primary}
            stroke={colors.background}
            strokeWidth={2}
          />
        </Svg>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  barChart: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-around",
    gap: 6,
  },
  bar: { flex: 1, maxWidth: 18, borderRadius: 9 },
});
