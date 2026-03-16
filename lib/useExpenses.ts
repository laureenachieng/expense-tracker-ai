"use client";

import { useState, useEffect, useCallback } from "react";
import { Expense, ExpenseFormData } from "./types";
import { generateId } from "./utils";

const STORAGE_KEY = "expense-tracker-data";

function loadFromStorage(): Expense[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveToStorage(expenses: Expense[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
  } catch {
    // ignore storage errors
  }
}

export function useExpenses() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setExpenses(loadFromStorage());
    setIsLoaded(true);
  }, []);

  const addExpense = useCallback((data: ExpenseFormData): void => {
    const expense: Expense = {
      id: generateId(),
      date: data.date,
      amount: parseFloat(data.amount),
      category: data.category,
      description: data.description.trim(),
      createdAt: new Date().toISOString(),
    };
    setExpenses((prev) => {
      const updated = [expense, ...prev].sort((a, b) =>
        b.date.localeCompare(a.date)
      );
      saveToStorage(updated);
      return updated;
    });
  }, []);

  const updateExpense = useCallback((id: string, data: ExpenseFormData): void => {
    setExpenses((prev) => {
      const updated = prev
        .map((e) =>
          e.id === id
            ? {
                ...e,
                date: data.date,
                amount: parseFloat(data.amount),
                category: data.category,
                description: data.description.trim(),
              }
            : e
        )
        .sort((a, b) => b.date.localeCompare(a.date));
      saveToStorage(updated);
      return updated;
    });
  }, []);

  const deleteExpense = useCallback((id: string): void => {
    setExpenses((prev) => {
      const updated = prev.filter((e) => e.id !== id);
      saveToStorage(updated);
      return updated;
    });
  }, []);

  return { expenses, isLoaded, addExpense, updateExpense, deleteExpense };
}
