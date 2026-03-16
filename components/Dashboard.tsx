"use client";

import { useMemo } from "react";
import { TrendingUp, TrendingDown, DollarSign, Calendar, Tag, BarChart2 } from "lucide-react";
import { Expense, CATEGORY_COLORS } from "@/lib/types";
import { formatCurrency, getTotalByCategory, getMonthlyTotal, getMonthlySpendingTrend } from "@/lib/utils";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { format, subMonths, parseISO } from "date-fns";

interface DashboardProps {
  expenses: Expense[];
}

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  color,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  sub?: string;
  color: string;
}) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-slate-500 mb-1">{label}</p>
          <p className="text-2xl font-bold text-slate-800">{value}</p>
          {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
        </div>
        <div className={`p-2.5 rounded-lg ${color}`}>
          <Icon size={20} />
        </div>
      </div>
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg shadow-lg p-3">
        <p className="text-xs font-medium text-slate-600 mb-1">{label}</p>
        <p className="text-sm font-bold text-slate-800">{formatCurrency(payload[0].value)}</p>
      </div>
    );
  }
  return null;
};

export default function Dashboard({ expenses }: DashboardProps) {
  const totalAll = useMemo(() => expenses.reduce((s, e) => s + e.amount, 0), [expenses]);
  const monthlyTotal = useMemo(() => getMonthlyTotal(expenses), [expenses]);
  const byCategory = useMemo(() => getTotalByCategory(expenses), [expenses]);
  const trend = useMemo(() => getMonthlySpendingTrend(expenses), [expenses]);

  const topCategory = useMemo(() => {
    const entries = Object.entries(byCategory);
    if (!entries.length) return null;
    return entries.sort((a, b) => b[1] - a[1])[0];
  }, [byCategory]);

  const lastMonthTotal = useMemo(() => {
    const last = format(subMonths(new Date(), 1), "MMM yyyy");
    return expenses
      .filter((e) => {
        try {
          return format(parseISO(e.date), "MMM yyyy") === last;
        } catch {
          return false;
        }
      })
      .reduce((s, e) => s + e.amount, 0);
  }, [expenses]);

  const monthChange = lastMonthTotal > 0
    ? ((monthlyTotal - lastMonthTotal) / lastMonthTotal) * 100
    : null;

  const pieData = Object.entries(byCategory)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);

  if (expenses.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
        <BarChart2 size={40} className="mx-auto text-slate-300 mb-3" />
        <p className="text-slate-400 text-sm">Add expenses to see your dashboard analytics.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={DollarSign}
          label="Total Spending"
          value={formatCurrency(totalAll)}
          sub={`${expenses.length} transactions`}
          color="bg-indigo-50 text-indigo-600"
        />
        <StatCard
          icon={Calendar}
          label="This Month"
          value={formatCurrency(monthlyTotal)}
          sub={
            monthChange !== null
              ? `${monthChange >= 0 ? "+" : ""}${monthChange.toFixed(0)}% vs last month`
              : "No prior month data"
          }
          color="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          icon={Tag}
          label="Top Category"
          value={topCategory ? topCategory[0] : "—"}
          sub={topCategory ? formatCurrency(topCategory[1]) : undefined}
          color="bg-amber-50 text-amber-600"
        />
        <StatCard
          icon={monthChange !== null && monthChange >= 0 ? TrendingUp : TrendingDown}
          label="Avg per Transaction"
          value={expenses.length > 0 ? formatCurrency(totalAll / expenses.length) : "—"}
          sub="across all time"
          color="bg-purple-50 text-purple-600"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly trend */}
        {trend.length > 1 && (
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-slate-700 mb-4">Monthly Spending Trend</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={trend} margin={{ top: 0, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `$${v}`}
                />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: "#f8fafc" }} />
                <Bar dataKey="total" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Category breakdown */}
        {pieData.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-slate-700 mb-4">Spending by Category</h3>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {pieData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={CATEGORY_COLORS[entry.name as keyof typeof CATEGORY_COLORS] ?? "#6b7280"}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => [formatCurrency(Number(value)), "Amount"]}
                  contentStyle={{
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                    fontSize: "12px",
                  }}
                />
                <Legend
                  iconType="circle"
                  iconSize={8}
                  formatter={(value) => (
                    <span style={{ fontSize: "12px", color: "#64748b" }}>{value}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Category breakdown table */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-slate-700 mb-4">Category Breakdown</h3>
        <div className="space-y-3">
          {Object.entries(byCategory)
            .sort((a, b) => b[1] - a[1])
            .map(([cat, total]) => {
              const pct = totalAll > 0 ? (total / totalAll) * 100 : 0;
              const color = CATEGORY_COLORS[cat as keyof typeof CATEGORY_COLORS] ?? "#6b7280";
              return (
                <div key={cat}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-slate-600">{cat}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-slate-400">{pct.toFixed(1)}%</span>
                      <span className="text-sm font-medium text-slate-700">{formatCurrency(total)}</span>
                    </div>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, backgroundColor: color }}
                    />
                  </div>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
