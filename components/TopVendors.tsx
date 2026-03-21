"use client";

import { useMemo } from "react";
import { Store } from "lucide-react";
import { Expense, Category, CATEGORY_BG } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";

interface VendorStat {
  vendor: string;
  total: number;
  count: number;
  percentage: number;
  topCategory: Category;
}

function computeVendorStats(expenses: Expense[]): VendorStat[] {
  const map = new Map<string, { total: number; count: number; categories: Map<Category, number> }>();

  for (const expense of expenses) {
    const vendor = expense.description.trim() || "Unknown";
    const entry = map.get(vendor) ?? { total: 0, count: 0, categories: new Map() };
    entry.total += expense.amount;
    entry.count += 1;
    entry.categories.set(expense.category, (entry.categories.get(expense.category) ?? 0) + expense.amount);
    map.set(vendor, entry);
  }

  const grandTotal = Array.from(map.values()).reduce((sum, e) => sum + e.total, 0);

  return Array.from(map.entries())
    .map(([vendor, entry]) => {
      const topCategory = Array.from(entry.categories.entries()).sort((a, b) => b[1] - a[1])[0][0];
      return {
        vendor,
        total: entry.total,
        count: entry.count,
        percentage: grandTotal > 0 ? (entry.total / grandTotal) * 100 : 0,
        topCategory,
      };
    })
    .sort((a, b) => b.total - a.total);
}

interface VendorRowProps {
  rank: number;
  stat: VendorStat;
  maxTotal: number;
}

function VendorRow({ rank, stat, maxTotal }: VendorRowProps) {
  const barWidth = maxTotal > 0 ? (stat.total / maxTotal) * 100 : 0;
  const badge = CATEGORY_BG[stat.topCategory];

  return (
    <div className="flex items-center gap-4 py-3 border-b border-slate-100 last:border-0">
      <span className="w-6 text-center text-sm font-semibold text-slate-400">{rank}</span>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1.5">
          <span className="text-sm font-medium text-slate-800 truncate">{stat.vendor}</span>
          <span className={`shrink-0 px-1.5 py-0.5 rounded-full text-xs font-medium ${badge}`}>
            {stat.topCategory}
          </span>
        </div>
        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full bg-indigo-500 transition-all"
            style={{ width: `${barWidth}%` }}
          />
        </div>
      </div>

      <div className="text-right min-w-[110px]">
        <div className="text-sm font-semibold text-slate-800">{formatCurrency(stat.total)}</div>
        <div className="text-xs text-slate-400">
          {stat.percentage.toFixed(1)}% · {stat.count} {stat.count === 1 ? "txn" : "txns"}
        </div>
      </div>
    </div>
  );
}

interface TopVendorsProps {
  expenses: Expense[];
}

export default function TopVendors({ expenses }: TopVendorsProps) {
  const stats = useMemo(() => computeVendorStats(expenses), [expenses]);
  const maxTotal = stats[0]?.total ?? 0;

  if (expenses.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-10 text-center">
        <Store size={32} className="mx-auto text-slate-300 mb-3" />
        <p className="text-slate-500 font-medium">No expenses yet</p>
        <p className="text-slate-400 text-sm mt-1">Add expenses to see vendor rankings.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
      <div className="px-5 py-4 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <Store size={16} className="text-indigo-600" />
          <h2 className="text-base font-semibold text-slate-800">Top Vendors</h2>
        </div>
        <p className="text-xs text-slate-400 mt-0.5">Ranked by total spending · badge shows primary category</p>
      </div>

      <div className="px-5">
        {stats.map((stat, i) => (
          <VendorRow key={stat.vendor} rank={i + 1} stat={stat} maxTotal={maxTotal} />
        ))}
      </div>
    </div>
  );
}
