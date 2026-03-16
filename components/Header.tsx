"use client";

import { Wallet, Download } from "lucide-react";
import { Expense } from "@/lib/types";
import { exportToCSV } from "@/lib/utils";

interface HeaderProps {
  expenses: Expense[];
}

export default function Header({ expenses }: HeaderProps) {
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-10 shadow-sm">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-600 rounded-lg">
            <Wallet size={18} className="text-white" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-800 leading-none">ExpenseTracker</h1>
            <p className="text-xs text-slate-400 mt-0.5">Personal Finance Manager</p>
          </div>
        </div>
        <button
          onClick={() => exportToCSV(expenses)}
          disabled={expenses.length === 0}
          className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Download size={15} />
          <span className="hidden sm:inline">Export CSV</span>
        </button>
      </div>
    </header>
  );
}
