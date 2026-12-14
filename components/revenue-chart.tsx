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
import { money } from "@/lib/demo";
export function RevenueChart({ values }: { values: [string, number][] }) {
  if (!values.length) return <p>No successful payments in this period.</p>;
  return (
    <div style={{ height: 200, marginTop: 16 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={values.map(([date, amount]) => ({ date, amount }))}>
          <CartesianGrid vertical={false} stroke="#dde1e6" />
          <XAxis
            dataKey="date"
            tickFormatter={(v) => v.slice(5)}
            minTickGap={28}
          />
          <YAxis
            width={45}
            tickFormatter={(v) => Math.round(v / 100000) + "k"}
          />
          <Tooltip formatter={(value) => money(Number(value))} />
          <Bar
            name="Revenue (INR)"
            dataKey="amount"
            fill="#8e2941"
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
