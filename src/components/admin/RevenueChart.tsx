"use client";
import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import {
  ChartContainer,
  ChartTooltipContent,
  ChartLegendContent,
} from "@/components/ui/chart";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as ReTooltip,
  Legend as ReLegend,
  ResponsiveContainer,
} from "recharts";
// ← 1. import the Lucide icon you want
import { TrendingUp } from "lucide-react";

type RangeKey = 7 | 30 | 90;

export default function RevenueChart() {
  const [isVisible, setIsVisible] = useState(false);
  const [range, setRange] = useState<RangeKey>(7);

  useEffect(() => {
    setIsVisible(true);
  }, []);

  const data = useMemo(() => {
    if (!isVisible) return [];
    const today = new Date();
    return Array.from({ length: range }, (_, i) => {
      const d = new Date(today);
      d.setDate(today.getDate() - (range - 1 - i));
      return {
        date: d.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        revenue: Math.floor(2000 + Math.random() * 3000),
      };
    });
  }, [isVisible, range]);

  const summary = useMemo(() => {
    const total = data.reduce((sum, x) => sum + x.revenue, 0);
    const prev = total * 0.9;
    const change = prev ? ((total - prev) / prev) * 100 : 0;
    return { total, change };
  }, [data]);

  return (
    <div
      className={`bg-white rounded-lg shadow-lg p-6 transition-all duration-500 ${
        isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-bold text-gray-900">Revenue Overview</h2>
        <div className="flex space-x-2">
          {[7, 30, 90].map((r) => (
            <Button
              key={r}
              size="sm"
              variant={range === r ? "default" : "outline"}
              onClick={() => setRange(r as RangeKey)}
            >
              {r}d
            </Button>
          ))}
        </div>
      </div>

      {/* Chart */}
      <div className="h-64 mb-10">
        <ChartContainer
          id="revenue"
          config={{
            revenue: {
              label: "Revenue",
              color: "#f04438",
              icon: TrendingUp, // ← 2. pass it into your config
            },
          }}
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={data}
              margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
            >
              <CartesianGrid stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis tickFormatter={(v) => `$${v}`} tick={{ fontSize: 12 }} />
              <ReTooltip content={<ChartTooltipContent />} />
              <ReLegend content={<ChartLegendContent />} />
              <Line
                type="monotone"
                dataKey="revenue"
                stroke="var(--color-revenue)"
                fill="var(--color-revenue)"
                fillOpacity={0.2}
                dot={{ r: 3 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartContainer>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 text-center m">
        <div>
          <p className="text-sm text-gray-600">Total ({range}d)</p>
          <p className="text-lg font-bold text-gray-900">
            ${summary.total.toLocaleString()}
          </p>
        </div>
        <div>
          <p className="text-sm text-gray-600">Change</p>
          <p
            className={`text-lg font-bold ${
              summary.change >= 0 ? "text-green-600" : "text-red-600"
            }`}
          >
            {summary.change >= 0 ? "+" : ""}
            {summary.change.toFixed(1)}%
          </p>
        </div>
      </div>
    </div>
  );
}
