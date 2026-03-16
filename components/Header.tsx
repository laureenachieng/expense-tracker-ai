"use client";

import { Wallet, Share2 } from "lucide-react";
import { Expense } from "@/lib/types";

interface HeaderProps {
  expenses: Expense[];
  onOpenExportHub: () => void;
}

export default function Header({ expenses, onOpenExportHub }: HeaderProps) {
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
          onClick={onOpenExportHub}
          disabled={expenses.length === 0}
          className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed border border-indigo-200"
        >
          <Share2 size={15} />
          <span className="hidden sm:inline">Export & Share</span>
        </button>
      </div>
    </header>
  );
}
