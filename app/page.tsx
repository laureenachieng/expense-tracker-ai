"use client";

import { useState } from "react";
import { LayoutDashboard, List, Plus, Store, Tag, TrendingUp } from "lucide-react";
import Header from "@/components/Header";
import Dashboard from "@/components/Dashboard";
import AnalyticsDashboard from "@/components/AnalyticsDashboard";
import ExpenseForm from "@/components/ExpenseForm";
import ExpenseList from "@/components/ExpenseList";
import ExportHub from "@/components/ExportHub";
import TopExpenseCategories from "@/components/TopExpenseCategories";
import TopVendors from "@/components/TopVendors";
import { useExpenses } from "@/lib/useExpenses";

type Tab = "dashboard" | "analytics" | "expenses" | "top-categories" | "top-vendors";

export default function Home() {
  const { expenses, isLoaded, addExpense, updateExpense, deleteExpense } = useExpenses();
  const [activeTab, setActiveTab] = useState<Tab>("dashboard");
  const [showAddForm, setShowAddForm] = useState(false);
  const [showExportHub, setShowExportHub] = useState(false);

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-slate-400">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Header expenses={expenses} onOpenExportHub={() => setShowExportHub(true)} />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
        {/* Tab Navigation */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex gap-1 bg-white border border-slate-200 rounded-lg p-1 shadow-sm">
            <button
              onClick={() => setActiveTab("dashboard")}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                activeTab === "dashboard"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"
              }`}
            >
              <LayoutDashboard size={15} />
              Dashboard
            </button>
            <button
              onClick={() => setActiveTab("analytics")}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                activeTab === "analytics"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"
              }`}
            >
              <TrendingUp size={15} />
              Analytics
            </button>
            <button
              onClick={() => setActiveTab("expenses")}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                activeTab === "expenses"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"
              }`}
            >
              <List size={15} />
              Expenses
              {expenses.length > 0 && (
                <span
                  className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${
                    activeTab === "expenses"
                      ? "bg-indigo-500 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {expenses.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab("top-categories")}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                activeTab === "top-categories"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Tag size={15} />
              Top Categories
            </button>
            <button
              onClick={() => setActiveTab("top-vendors")}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                activeTab === "top-vendors"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Store size={15} />
              Top Vendors
            </button>
          </div>

          <button
            onClick={() => {
              setShowAddForm((v) => !v);
              setActiveTab("expenses");
            }}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg shadow-sm transition-colors"
          >
            <Plus size={16} />
            <span className="hidden sm:inline">Add Expense</span>
            <span className="sm:hidden">Add</span>
          </button>
        </div>

        {/* Add Expense Form (collapsible) */}
        {showAddForm && activeTab === "expenses" && (
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-slate-800">New Expense</h2>
            </div>
            <ExpenseForm
              onSubmit={(data) => {
                addExpense(data);
                setShowAddForm(false);
              }}
              onCancel={() => setShowAddForm(false)}
            />
          </div>
        )}

        {/* Dashboard Tab */}
        {activeTab === "dashboard" && <Dashboard expenses={expenses} />}

        {/* Analytics Tab */}
        {activeTab === "analytics" && <AnalyticsDashboard expenses={expenses} />}

        {/* Expenses Tab */}
        {activeTab === "expenses" && (
          <ExpenseList
            expenses={expenses}
            onUpdate={updateExpense}
            onDelete={deleteExpense}
          />
        )}

        {/* Top Categories Tab */}
        {activeTab === "top-categories" && (
          <TopExpenseCategories expenses={expenses} />
        )}

        {/* Top Vendors Tab */}
        {activeTab === "top-vendors" && <TopVendors expenses={expenses} />}
      </main>

      <ExportHub
        expenses={expenses}
        open={showExportHub}
        onClose={() => setShowExportHub(false)}
      />
    </div>
  );
}
