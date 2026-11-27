"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CategorySpend } from "@/lib/format";
import { formatAmount } from "@/lib/format";

export function CategoryChart({ data }: { data: CategorySpend[] }) {
  if (data.length === 0) {
    return (
      <div className="flex h-[240px] items-center justify-center border border-dashed border-border text-sm text-muted-foreground">
        Category totals will appear after your first expense.
      </div>
    );
  }

  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 4, right: 24, bottom: 4, left: 0 }}
          barCategoryGap={12}
        >
          <CartesianGrid
            horizontal={false}
            stroke="#e5e4de"
            strokeDasharray="2 4"
          />
          <XAxis
            type="number"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "#85867f", fontSize: 10 }}
            tickFormatter={(value: number) => formatAmount(value)}
          />
          <YAxis
            type="category"
            dataKey="category"
            width={104}
            axisLine={false}
            tickLine={false}
            tick={{ fill: "#55574f", fontSize: 11 }}
          />
          <Tooltip
            cursor={{ fill: "#eeede7" }}
            contentStyle={{
              border: "1px solid #deded7",
              borderRadius: "3px",
              boxShadow: "0 6px 20px rgba(34, 36, 31, 0.08)",
              fontSize: "12px",
            }}
            formatter={(value) => [formatAmount(Number(value)), "Spent"]}
          />
          <Bar
            dataKey="amount"
            fill="#68745d"
            maxBarSize={17}
            radius={[0, 2, 2, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
