"use client";

import { useMemo } from "react";
import { Tag } from "lucide-react";
import { Expense, Category, CATEGORY_COLORS, CATEGORY_BG } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";

interface CategoryStat {
  category: Category;
  total: number;
  count: number;
  percentage: number;
}

function computeCategoryStats(expenses: Expense[]): CategoryStat[] {
  const totals: Partial<Record<Category, { total: number; count: number }>> = {};

  for (const expense of expenses) {
    const entry = totals[expense.category] ?? { total: 0, count: 0 };
    entry.total += expense.amount;
    entry.count += 1;
    totals[expense.category] = entry;
  }

  const grandTotal = Object.values(totals).reduce((sum, e) => sum + e!.total, 0);

  return Object.entries(totals)
    .map(([category, entry]) => ({
      category: category as Category,
      total: entry!.total,
      count: entry!.count,
      percentage: grandTotal > 0 ? (entry!.total / grandTotal) * 100 : 0,
    }))
    .sort((a, b) => b.total - a.total);
}

interface CategoryRowProps {
  rank: number;
  stat: CategoryStat;
  maxTotal: number;
}

function CategoryRow({ rank, stat, maxTotal }: CategoryRowProps) {
  const barWidth = maxTotal > 0 ? (stat.total / maxTotal) * 100 : 0;
  const color = CATEGORY_COLORS[stat.category];
  const badge = CATEGORY_BG[stat.category];

  return (
    <div className="flex items-center gap-4 py-3 border-b border-slate-100 last:border-0">
      <span className="w-6 text-center text-sm font-semibold text-slate-400">{rank}</span>

      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${badge}`}>
        {stat.category}
      </span>

      <div className="flex-1">
        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all"
            style={{ width: `${barWidth}%`, backgroundColor: color }}
          />
        </div>
      </div>

      <div className="text-right min-w-[100px]">
        <div className="text-sm font-semibold text-slate-800">{formatCurrency(stat.total)}</div>
        <div className="text-xs text-slate-400">
          {stat.percentage.toFixed(1)}% · {stat.count} {stat.count === 1 ? "expense" : "expenses"}
        </div>
      </div>
    </div>
  );
}

interface TopExpenseCategoriesProps {
  expenses: Expense[];
}

export default function TopExpenseCategories({ expenses }: TopExpenseCategoriesProps) {
  const stats = useMemo(() => computeCategoryStats(expenses), [expenses]);
  const maxTotal = stats[0]?.total ?? 0;

  if (expenses.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-10 text-center">
        <Tag size={32} className="mx-auto text-slate-300 mb-3" />
        <p className="text-slate-500 font-medium">No expenses yet</p>
        <p className="text-slate-400 text-sm mt-1">Add expenses to see category rankings.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
      <div className="px-5 py-4 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <Tag size={16} className="text-indigo-600" />
          <h2 className="text-base font-semibold text-slate-800">Top Expense Categories</h2>
        </div>
        <p className="text-xs text-slate-400 mt-0.5">Ranked by total spending across all expenses</p>
      </div>

      <div className="px-5">
        {stats.map((stat, i) => (
          <CategoryRow key={stat.category} rank={i + 1} stat={stat} maxTotal={maxTotal} />
        ))}
      </div>
    </div>
  );
}
