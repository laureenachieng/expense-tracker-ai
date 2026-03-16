"use client";

import { useState, useEffect } from "react";
import { X, Plus, Save } from "lucide-react";
import { CATEGORIES, Category, Expense, ExpenseFormData } from "@/lib/types";
import { format } from "date-fns";

interface ExpenseFormProps {
  onSubmit: (data: ExpenseFormData) => void;
  onCancel?: () => void;
  editingExpense?: Expense | null;
}

const defaultForm: ExpenseFormData = {
  date: format(new Date(), "yyyy-MM-dd"),
  amount: "",
  category: "Food",
  description: "",
};

interface FormErrors {
  date?: string;
  amount?: string;
  description?: string;
}

export default function ExpenseForm({ onSubmit, onCancel, editingExpense }: ExpenseFormProps) {
  const [form, setForm] = useState<ExpenseFormData>(defaultForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (editingExpense) {
      setForm({
        date: editingExpense.date,
        amount: editingExpense.amount.toString(),
        category: editingExpense.category,
        description: editingExpense.description,
      });
    } else {
      setForm(defaultForm);
    }
    setErrors({});
    setSubmitted(false);
  }, [editingExpense]);

  function validate(f: ExpenseFormData): FormErrors {
    const errs: FormErrors = {};
    if (!f.date) errs.date = "Date is required";
    const amt = parseFloat(f.amount);
    if (!f.amount || isNaN(amt) || amt <= 0) {
      errs.amount = "Enter a valid amount greater than 0";
    } else if (amt > 1_000_000) {
      errs.amount = "Amount seems too large";
    }
    if (!f.description.trim()) {
      errs.description = "Description is required";
    } else if (f.description.trim().length > 200) {
      errs.description = "Description must be under 200 characters";
    }
    return errs;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    const errs = validate(form);
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    onSubmit(form);
    if (!editingExpense) {
      setForm({ ...defaultForm, date: form.date, category: form.category });
      setSubmitted(false);
    }
  }

  function handleChange(field: keyof ExpenseFormData, value: string) {
    const updated = { ...form, [field]: value };
    setForm(updated);
    if (submitted) {
      setErrors(validate(updated));
    }
  }

  const isEditing = !!editingExpense;

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Date */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Date <span className="text-red-500">*</span>
          </label>
          <input
            type="date"
            value={form.date}
            onChange={(e) => handleChange("date", e.target.value)}
            max={format(new Date(), "yyyy-MM-dd")}
            className={`w-full px-3 py-2 rounded-lg border text-sm transition-colors
              ${errors.date
                ? "border-red-400 bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-300"
                : "border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400"
              }`}
          />
          {errors.date && <p className="mt-1 text-xs text-red-500">{errors.date}</p>}
        </div>

        {/* Amount */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Amount (USD) <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-medium">$</span>
            <input
              type="number"
              value={form.amount}
              onChange={(e) => handleChange("amount", e.target.value)}
              placeholder="0.00"
              min="0.01"
              step="0.01"
              className={`w-full pl-7 pr-3 py-2 rounded-lg border text-sm transition-colors
                ${errors.amount
                  ? "border-red-400 bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-300"
                  : "border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400"
                }`}
            />
          </div>
          {errors.amount && <p className="mt-1 text-xs text-red-500">{errors.amount}</p>}
        </div>

        {/* Category */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Category <span className="text-red-500">*</span>
          </label>
          <select
            value={form.category}
            onChange={(e) => handleChange("category", e.target.value as Category)}
            className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400 transition-colors"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Description <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={form.description}
            onChange={(e) => handleChange("description", e.target.value)}
            placeholder="What did you spend on?"
            maxLength={200}
            className={`w-full px-3 py-2 rounded-lg border text-sm transition-colors
              ${errors.description
                ? "border-red-400 bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-300"
                : "border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400"
              }`}
          />
          {errors.description && <p className="mt-1 text-xs text-red-500">{errors.description}</p>}
        </div>
      </div>

      <div className="flex gap-3 mt-5">
        <button
          type="submit"
          className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition-colors shadow-sm"
        >
          {isEditing ? <Save size={16} /> : <Plus size={16} />}
          {isEditing ? "Save Changes" : "Add Expense"}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-600 text-sm font-medium rounded-lg border border-slate-200 transition-colors"
          >
            <X size={16} />
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
