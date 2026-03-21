import { Expense, Category } from "./types";
import { format, parseISO, getDay, startOfWeek, endOfWeek, isWithinInterval } from "date-fns";

export interface WeeklyTrend {
  week: string;
  total: number;
}

export interface DayOfWeekPattern {
  day: string;
  total: number;
  count: number;
  avg: number;
}

export interface TopExpense {
  expense: Expense;
  rank: number;
}

export interface SpendingInsight {
  type: "warning" | "info" | "success";
  message: string;
}

export interface CategoryTrend {
  category: Category;
  currentMonth: number;
  lastMonth: number;
  change: number; // percentage
}

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function getWeeklySpendingTrend(expenses: Expense[]): WeeklyTrend[] {
  const weekly: Record<string, number> = {};
  expenses.forEach((e) => {
    try {
      const d = parseISO(e.date);
      const weekStart = format(startOfWeek(d), "MMM d");
      weekly[weekStart] = (weekly[weekStart] || 0) + e.amount;
    } catch {
      // skip
    }
  });
  return Object.entries(weekly)
    .map(([week, total]) => ({ week, total }))
    .slice(-8);
}

export function getDayOfWeekPattern(expenses: Expense[]): DayOfWeekPattern[] {
  const byDay: Record<number, { total: number; count: number }> = {};
  expenses.forEach((e) => {
    try {
      const d = parseISO(e.date);
      const day = getDay(d);
      if (!byDay[day]) byDay[day] = { total: 0, count: 0 };
      byDay[day].total += e.amount;
      byDay[day].count += 1;
    } catch {
      // skip
    }
  });
  return DAY_NAMES.map((name, i) => {
    const data = byDay[i] ?? { total: 0, count: 0 };
    return {
      day: name,
      total: data.total,
      count: data.count,
      avg: data.count > 0 ? data.total / data.count : 0,
    };
  });
}

export function getTopExpenses(expenses: Expense[], limit = 5): TopExpense[] {
  return [...expenses]
    .sort((a, b) => b.amount - a.amount)
    .slice(0, limit)
    .map((expense, i) => ({ expense, rank: i + 1 }));
}

export function getCategoryTrends(expenses: Expense[]): CategoryTrend[] {
  const now = new Date();
  const currentMonthKey = format(now, "yyyy-MM");
  const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthKey = format(lastMonthDate, "yyyy-MM");

  const currentTotals: Record<string, number> = {};
  const lastTotals: Record<string, number> = {};

  expenses.forEach((e) => {
    const monthKey = e.date.slice(0, 7);
    if (monthKey === currentMonthKey) {
      currentTotals[e.category] = (currentTotals[e.category] || 0) + e.amount;
    } else if (monthKey === lastMonthKey) {
      lastTotals[e.category] = (lastTotals[e.category] || 0) + e.amount;
    }
  });

  const categories = new Set([
    ...Object.keys(currentTotals),
    ...Object.keys(lastTotals),
  ]) as Set<Category>;

  return Array.from(categories)
    .map((category) => {
      const current = currentTotals[category] ?? 0;
      const last = lastTotals[category] ?? 0;
      const change = last > 0 ? ((current - last) / last) * 100 : 0;
      return { category, currentMonth: current, lastMonth: last, change };
    })
    .sort((a, b) => b.currentMonth - a.currentMonth);
}

export function generateInsights(expenses: Expense[]): SpendingInsight[] {
  const insights: SpendingInsight[] = [];
  if (expenses.length === 0) return insights;

  const totals: Record<string, number> = {};
  expenses.forEach((e) => {
    totals[e.category] = (totals[e.category] || 0) + e.amount;
  });

  const grandTotal = Object.values(totals).reduce((s, v) => s + v, 0);
  const sorted = Object.entries(totals).sort((a, b) => b[1] - a[1]);

  // Top category dominance
  if (sorted.length > 0) {
    const [topCat, topAmt] = sorted[0];
    const pct = (topAmt / grandTotal) * 100;
    if (pct > 50) {
      insights.push({
        type: "warning",
        message: `${topCat} accounts for ${pct.toFixed(0)}% of all spending — consider if this is expected.`,
      });
    }
  }

  // Day-of-week pattern
  const pattern = getDayOfWeekPattern(expenses);
  const maxDay = pattern.reduce((a, b) => (b.avg > a.avg ? b : a));
  if (maxDay.count > 0) {
    insights.push({
      type: "info",
      message: `Your highest average spending day is ${maxDay.day} — averaging $${maxDay.avg.toFixed(2)} per transaction.`,
    });
  }

  // Month-over-month comparison
  const trends = getCategoryTrends(expenses);
  const bigIncreases = trends.filter((t) => t.change > 50 && t.lastMonth > 0);
  bigIncreases.forEach((t) => {
    insights.push({
      type: "warning",
      message: `${t.category} spending is up ${t.change.toFixed(0)}% vs last month.`,
    });
  });

  const bigDecreases = trends.filter((t) => t.change < -30 && t.lastMonth > 0);
  bigDecreases.forEach((t) => {
    insights.push({
      type: "success",
      message: `${t.category} spending is down ${Math.abs(t.change).toFixed(0)}% vs last month — great progress!`,
    });
  });

  if (insights.length === 0) {
    insights.push({
      type: "info",
      message: "Spending looks balanced across categories. Keep tracking to see trends over time.",
    });
  }

  return insights.slice(0, 4);
}
