"use client";

import { useState } from "react";
import { Pencil, Trash2, ChevronDown, ChevronUp, Search, X } from "lucide-react";
import { Expense, FilterState, CATEGORIES, CATEGORY_BG } from "@/lib/types";
import { formatCurrency, formatDate, filterExpenses } from "@/lib/utils";
import ExpenseForm from "./ExpenseForm";
import { ExpenseFormData } from "@/lib/types";

interface ExpenseListProps {
  expenses: Expense[];
  onUpdate: (id: string, data: ExpenseFormData) => void;
  onDelete: (id: string) => void;
}

const defaultFilters: FilterState = {
  startDate: "",
  endDate: "",
  category: "All",
  search: "",
};

export default function ExpenseList({ expenses, onUpdate, onDelete }: ExpenseListProps) {
  const [filters, setFilters] = useState<FilterState>(defaultFilters);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");

  const filtered = filterExpenses(expenses, filters);
  const sorted = [...filtered].sort((a, b) =>
    sortOrder === "desc"
      ? b.date.localeCompare(a.date)
      : a.date.localeCompare(b.date)
  );

  const editingExpense = editingId ? expenses.find((e) => e.id === editingId) : null;

  function handleUpdate(data: ExpenseFormData) {
    if (editingId) {
      onUpdate(editingId, data);
      setEditingId(null);
    }
  }

  function clearFilters() {
    setFilters(defaultFilters);
  }

  const hasActiveFilters =
    filters.category !== "All" ||
    filters.search !== "" ||
    filters.startDate !== "" ||
    filters.endDate !== "";

  return (
    <div>
      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 mb-4 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search */}
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
              placeholder="Search expenses..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400 transition-colors"
            />
          </div>

          {/* Category */}
          <select
            value={filters.category}
            onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value as FilterState["category"] }))}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400 transition-colors bg-white"
          >
            <option value="All">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          {/* Date range */}
          <input
            type="date"
            value={filters.startDate}
            onChange={(e) => setFilters((f) => ({ ...f, startDate: e.target.value }))}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400 transition-colors"
            placeholder="Start date"
          />
          <div className="flex gap-2">
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters((f) => ({ ...f, endDate: e.target.value }))}
              className="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400 transition-colors"
              placeholder="End date"
            />
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="px-3 py-2 text-sm text-slate-500 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                title="Clear filters"
              >
                <X size={15} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Results count + sort */}
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm text-slate-500">
          {sorted.length} {sorted.length === 1 ? "expense" : "expenses"}
          {hasActiveFilters && " (filtered)"}
        </p>
        <button
          onClick={() => setSortOrder((o) => (o === "desc" ? "asc" : "desc"))}
          className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 transition-colors"
        >
          Date
          {sortOrder === "desc" ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
        </button>
      </div>

      {/* List */}
      {sorted.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
          <p className="text-slate-400 text-sm">
            {hasActiveFilters
              ? "No expenses match your filters."
              : "No expenses yet. Add your first expense above."}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {sorted.map((expense) => (
            <div key={expense.id}>
              {editingId === expense.id ? (
                <div className="bg-white rounded-xl border border-indigo-300 p-4 shadow-sm">
                  <p className="text-sm font-medium text-indigo-700 mb-3">Edit Expense</p>
                  <ExpenseForm
                    onSubmit={handleUpdate}
                    onCancel={() => setEditingId(null)}
                    editingExpense={editingExpense}
                  />
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-slate-200 hover:border-slate-300 p-4 shadow-sm flex items-center justify-between gap-3 transition-colors group">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="text-center min-w-[52px]">
                      <p className="text-xs text-slate-400 leading-none">
                        {formatDate(expense.date).split(" ")[0]}
                      </p>
                      <p className="text-sm font-semibold text-slate-700">
                        {formatDate(expense.date).split(" ")[1]}
                      </p>
                      <p className="text-xs text-slate-400">
                        {formatDate(expense.date).split(" ")[2]}
                      </p>
                    </div>
                    <div className="w-px h-10 bg-slate-100" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-800 truncate">
                        {expense.description}
                      </p>
                      <span className={`inline-block mt-0.5 text-xs font-medium px-2 py-0.5 rounded-full ${CATEGORY_BG[expense.category]}`}>
                        {expense.category}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <p className="text-base font-semibold text-slate-800">
                      {formatCurrency(expense.amount)}
                    </p>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => setEditingId(expense.id)}
                        className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                        title="Edit"
                      >
                        <Pencil size={14} />
                      </button>
                      {deleteConfirmId === expense.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => {
                              onDelete(expense.id);
                              setDeleteConfirmId(null);
                            }}
                            className="px-2 py-1 text-xs text-white bg-red-500 hover:bg-red-600 rounded-lg transition-colors"
                          >
                            Delete
                          </button>
                          <button
                            onClick={() => setDeleteConfirmId(null)}
                            className="px-2 py-1 text-xs text-slate-500 hover:text-slate-700 bg-slate-100 rounded-lg transition-colors"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setDeleteConfirmId(expense.id)}
                          className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
