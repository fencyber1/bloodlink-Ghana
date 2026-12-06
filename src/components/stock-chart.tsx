"use client";

import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

export type StockChartPoint = {
  bloodType: string;
  units: number;
  /** Optional stock state — colours the bar when provided. */
  level?: "ok" | "watch" | "low";
};

const chartConfig = {
  units: {
    label: "Units on hand",
    color: "#c8102e",
  },
} satisfies ChartConfig;

const LEVEL_FILL: Record<NonNullable<StockChartPoint["level"]>, string> = {
  low: "#ce1126",
  watch: "#d97706",
  ok: "#1a1a1a",
};

/** Units on hand per blood type. Bars are brand red unless a stock level is given. */
export function StockChart({ data }: { data: StockChartPoint[] }) {
  return (
    <ChartContainer
      config={chartConfig}
      className="aspect-auto h-[260px] w-full"
    >
      <BarChart
        data={data}
        accessibilityLayer
        margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
      >
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="bloodType"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
        />
        <YAxis tickLine={false} axisLine={false} allowDecimals={false} />
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent indicator="dot" />}
        />
        <Bar dataKey="units" fill="var(--color-units)" radius={[6, 6, 0, 0]}>
          {data.map((d) => (
            <Cell
              key={d.bloodType}
              fill={d.level ? LEVEL_FILL[d.level] : "var(--color-units)"}
            />
          ))}
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}
