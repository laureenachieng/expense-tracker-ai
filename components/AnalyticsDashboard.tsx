"use client";

import { useMemo } from "react";
import {
  TrendingUp,
  TrendingDown,
  Lightbulb,
  AlertTriangle,
  CheckCircle2,
  BarChart2,
} from "lucide-react";
import { Expense, CATEGORY_COLORS } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import {
  getWeeklySpendingTrend,
  getDayOfWeekPattern,
  getTopExpenses,
  getCategoryTrends,
  generateInsights,
  SpendingInsight,
} from "@/lib/analyticsUtils";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from "recharts";

interface AnalyticsDashboardProps {
  expenses: Expense[];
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

function InsightCard({ insight }: { insight: SpendingInsight }) {
  const config = {
    warning: {
      icon: AlertTriangle,
      bg: "bg-amber-50 border-amber-200",
      iconColor: "text-amber-500",
      textColor: "text-amber-800",
    },
    info: {
      icon: Lightbulb,
      bg: "bg-blue-50 border-blue-200",
      iconColor: "text-blue-500",
      textColor: "text-blue-800",
    },
    success: {
      icon: CheckCircle2,
      bg: "bg-emerald-50 border-emerald-200",
      iconColor: "text-emerald-500",
      textColor: "text-emerald-800",
    },
  }[insight.type];

  const Icon = config.icon;
  return (
    <div className={`flex items-start gap-3 p-3 rounded-xl border ${config.bg}`}>
      <Icon size={15} className={`mt-0.5 shrink-0 ${config.iconColor}`} />
      <p className={`text-xs leading-relaxed ${config.textColor}`}>{insight.message}</p>
    </div>
  );
}

export default function AnalyticsDashboard({ expenses }: AnalyticsDashboardProps) {
  const weeklyTrend = useMemo(() => getWeeklySpendingTrend(expenses), [expenses]);
  const dayPattern = useMemo(() => getDayOfWeekPattern(expenses), [expenses]);
  const topExpenses = useMemo(() => getTopExpenses(expenses, 5), [expenses]);
  const categoryTrends = useMemo(() => getCategoryTrends(expenses), [expenses]);
  const insights = useMemo(() => generateInsights(expenses), [expenses]);

  if (expenses.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
        <BarChart2 size={40} className="mx-auto text-slate-300 mb-3" />
        <p className="text-slate-400 text-sm">Add expenses to see analytics and insights.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Insights */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-slate-700 mb-3">Spending Insights</h3>
        <div className="space-y-2">
          {insights.map((insight, i) => (
            <InsightCard key={i} insight={insight} />
          ))}
        </div>
      </div>

      {/* Weekly trend + Day-of-week pattern */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {weeklyTrend.length > 1 && (
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-slate-700 mb-4">Weekly Spending</h3>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={weeklyTrend} margin={{ top: 0, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis
                  dataKey="week"
                  tick={{ fontSize: 10, fill: "#94a3b8" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `$${v}`}
                />
                <Tooltip content={<CustomTooltip />} />
                <Line
                  type="monotone"
                  dataKey="total"
                  stroke="#6366f1"
                  strokeWidth={2}
                  dot={{ r: 3, fill: "#6366f1" }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-700 mb-4">
            Avg Spend by Day of Week
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={dayPattern} margin={{ top: 0, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis
                dataKey="day"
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
              <Tooltip
                formatter={(value) => [formatCurrency(Number(value)), "Avg"]}
                contentStyle={{ borderRadius: "8px", border: "1px solid #e2e8f0", fontSize: "12px" }}
              />
              <Bar dataKey="avg" fill="#a855f7" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Category month-over-month trends */}
      {categoryTrends.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-700 mb-4">
            Category Trends (This Month vs Last)
          </h3>
          <div className="space-y-3">
            {categoryTrends.map((t) => {
              const color =
                CATEGORY_COLORS[t.category as keyof typeof CATEGORY_COLORS] ?? "#6b7280";
              const hasChange = t.lastMonth > 0;
              return (
                <div key={t.category} className="flex items-center gap-3">
                  <div
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: color }}
                  />
                  <span className="text-sm text-slate-600 w-28 shrink-0">{t.category}</span>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-slate-400">
                        {formatCurrency(t.currentMonth)}
                      </span>
                      {hasChange && (
                        <span
                          className={`flex items-center gap-0.5 text-xs font-medium ${
                            t.change >= 0 ? "text-red-500" : "text-emerald-600"
                          }`}
                        >
                          {t.change >= 0 ? (
                            <TrendingUp size={11} />
                          ) : (
                            <TrendingDown size={11} />
                          )}
                          {Math.abs(t.change).toFixed(0)}%
                        </span>
                      )}
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.min(100, (t.currentMonth / (categoryTrends[0].currentMonth || 1)) * 100)}%`,
                          backgroundColor: color,
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Top expenses */}
      {topExpenses.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-700 mb-4">Top Expenses</h3>
          <div className="space-y-2">
            {topExpenses.map(({ expense, rank }) => (
              <div key={expense.id} className="flex items-center gap-3 py-1">
                <span className="w-5 text-xs font-bold text-slate-400 text-center shrink-0">
                  {rank}
                </span>
                <div
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{
                    backgroundColor:
                      CATEGORY_COLORS[expense.category as keyof typeof CATEGORY_COLORS] ??
                      "#6b7280",
                  }}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-slate-700 truncate">{expense.description}</p>
                  <p className="text-xs text-slate-400">
                    {expense.category} · {expense.date}
                  </p>
                </div>
                <span className="text-sm font-semibold text-slate-800 shrink-0">
                  {formatCurrency(expense.amount)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
