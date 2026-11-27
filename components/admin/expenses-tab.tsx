"use client";

import { useState, useMemo } from "react";
import { Plus, Trash2, Edit2, Filter, Receipt, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import {
  listExpenses,
  saveExpense,
  deleteExpense,
  listExpenseCategories,
  listOrders,
} from "@/lib/local-db";
import { formatINR, formatDate } from "@/lib/utils";
import { ExpenseFormModal } from "./orders-tab";
import type { Expense, ExpenseCategory } from "@/types/references";

export function ExpensesTab() {
  const [expenses, setExpenses] = useState<Expense[]>(() => listExpenses());
  const categories = listExpenseCategories();
  const orders = listOrders();

  // Orders lookup map
  const ordersMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const o of orders) {
      map.set(o.id, `#${o.order_code} (${o.customer_name})`);
    }
    return map;
  }, [orders]);

  // Filters
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [scopeFilter, setScopeFilter] = useState<"all" | "order" | "general">("all");
  const [monthFilter, setMonthFilter] = useState<string>("all");

  // Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  const refreshData = () => {
    setExpenses(listExpenses());
  };

  // Available months
  const months = useMemo(() => {
    const set = new Set<string>();
    for (const e of expenses) {
      if (e.spentOn) set.add(e.spentOn.slice(0, 7));
      else if (e.createdAt) set.add(e.createdAt.slice(0, 7));
    }
    return Array.from(set).sort().reverse();
  }, [expenses]);

  // Filtered expenses
  const filtered = useMemo(() => {
    return expenses.filter((e) => {
      if (categoryFilter !== "all" && e.category !== categoryFilter) return false;
      if (scopeFilter === "order" && !e.orderId) return false;
      if (scopeFilter === "general" && e.orderId) return false;
      if (monthFilter !== "all" && !(e.spentOn || e.createdAt || "").startsWith(monthFilter)) {
        return false;
      }
      return true;
    });
  }, [expenses, categoryFilter, scopeFilter, monthFilter]);

  const totalFiltered = filtered.reduce((s, e) => s + e.amount * e.quantity, 0);

  const handleDelete = (id: string) => {
    if (confirm("Delete this expense record?")) {
      deleteExpense(id);
      refreshData();
    }
  };

  return (
    <div className="space-y-6">
      {/* Top action header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl text-text">Expenses & Costs</h1>
          <p className="mt-1 text-sm text-text-muted">
            Track studio overhead, packaging batches and per-order craft materials.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingExpense(null);
            setModalOpen(true);
          }}
          className="gap-2"
        >
          <Plus className="h-4 w-4" /> Add General Expense
        </Button>
      </div>

      {/* Filter and stats row */}
      <div className="card-soft flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-3">
          {/* Scope filter (All / Order / General) */}
          <select
            value={scopeFilter}
            onChange={(e) => setScopeFilter(e.target.value as any)}
            className="rounded-xl border border-border bg-surface px-3 py-2 text-sm text-text focus:border-sage focus:outline-none"
            aria-label="Filter by expense scope"
          >
            <option value="all">All Expenses</option>
            <option value="order">Order Specific Only</option>
            <option value="general">General Studio Only</option>
          </select>

          {/* Category filter */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-border bg-surface px-3 py-2 text-sm text-text focus:border-sage focus:outline-none"
            aria-label="Filter by category"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          {/* Month filter */}
          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="rounded-xl border border-border bg-surface px-3 py-2 text-sm text-text focus:border-sage focus:outline-none"
            aria-label="Filter by month"
          >
            <option value="all">All Months</option>
            {months.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          {(categoryFilter !== "all" || scopeFilter !== "all" || monthFilter !== "all") && (
            <button
              onClick={() => {
                setCategoryFilter("all");
                setScopeFilter("all");
                setMonthFilter("all");
              }}
              className="text-xs text-text-muted underline hover:text-text font-medium"
            >
              Reset
            </button>
          )}
        </div>

        <div className="text-right">
          <span className="text-xs text-text-muted font-medium">Total Filtered:</span>
          <p className="font-sans text-2xl font-semibold text-text tabular-nums">
            {formatINR(totalFiltered)}
          </p>
        </div>
      </div>

      {/* Expenses Table */}
      <div className="card-soft overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-16 text-center text-sm text-text-muted">
            No expenses found for the selected filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-text">
              <thead className="border-b border-border bg-ivory text-xs font-medium uppercase tracking-wider text-text-muted">
                <tr>
                  <th className="px-4 py-3 sm:px-6">Description</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Allocated To</th>
                  <th className="px-4 py-3">Spent On</th>
                  <th className="px-4 py-3 text-right">Unit Price</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((exp) => (
                  <tr key={exp.id} className="hover:bg-ivory/60 transition">
                    <td className="px-4 py-3.5 sm:px-6">
                      <div className="flex items-center gap-3">
                        {exp.receiptPhoto && (
                          <a
                            href={exp.receiptPhoto}
                            target="_blank"
                            rel="noreferrer"
                            className="shrink-0"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={exp.receiptPhoto}
                              alt="Receipt"
                              className="h-9 w-9 rounded-lg object-cover border border-border"
                            />
                          </a>
                        )}
                        <span className="font-medium text-text">{exp.description}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="rounded-full bg-ivory px-2.5 py-0.5 text-xs text-text border border-border">
                        {exp.category}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-text-muted">
                      {exp.orderId ? (
                        <span className="text-sage font-medium">
                          {ordersMap.get(exp.orderId) || `Order ${exp.orderId}`}
                        </span>
                      ) : (
                        <span className="italic text-text-muted">General Overhead</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-text-muted tabular-nums">
                      {exp.spentOn || exp.createdAt?.slice(0, 10)}
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums">
                      {formatINR(exp.amount)} × {exp.quantity}
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold font-sans text-base text-text tabular-nums">
                      {formatINR(exp.amount * exp.quantity)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        onClick={() => handleDelete(exp.id)}
                        className="rounded-lg p-1.5 text-text-muted hover:bg-rose-50 hover:text-destructive transition"
                        title="Delete expense"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal for adding general expense */}
      {modalOpen && (
        <ExpenseFormModal
          orderId={null}
          expense={editingExpense}
          onClose={() => setModalOpen(false)}
          onSaved={() => {
            setModalOpen(false);
            refreshData();
          }}
        />
      )}
    </div>
  );
}
