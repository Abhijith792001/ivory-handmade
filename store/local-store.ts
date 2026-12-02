"use client";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { DesignReference, Expense, ExpenseCategory, Order } from "@/types";
import { defaultExpenseCategories, seedReferences, seedSampleExpenses, seedSampleOrders } from "@/lib/local-seed";

interface LocalStoreState {
  orders: Order[];
  expenses: Expense[];
  references: DesignReference[];
  expenseCategories: ExpenseCategory[];

  // Orders
  saveOrder: (order: Order) => void;
  deleteOrder: (id: string) => void;
  updateOrderStatus: (id: string, status: Order["order_status"]) => void;
  updatePaymentStatus: (id: string, status: Order["payment_status"]) => void;

  // Expenses
  saveExpense: (expense: Expense) => void;
  deleteExpense: (id: string) => void;
  deleteExpensesForOrder: (orderId: string) => void;

  // References
  saveReference: (ref: DesignReference) => void;
  deleteReference: (id: string) => void;
  bulkAddReferences: (refs: DesignReference[]) => void;

  // Categories
  saveCategory: (category: ExpenseCategory) => void;
  deleteCategory: (id: string) => void;

  // Data management
  resetToSampleData: () => void;
  clearAllData: () => void;
  importAllData: (data: {
    orders?: Order[];
    expenses?: Expense[];
    references?: DesignReference[];
    expenseCategories?: ExpenseCategory[];
  }) => void;
}

export const useLocalStore = create<LocalStoreState>()(
  persist(
    (set) => ({
      orders: seedSampleOrders,
      expenses: seedSampleExpenses,
      references: seedReferences,
      expenseCategories: defaultExpenseCategories,

      // Orders
      saveOrder: (order) =>
        set((state) => {
          const index = state.orders.findIndex((o) => o.id === order.id);
          if (index >= 0) {
            const next = [...state.orders];
            next[index] = order;
            return { orders: next };
          }
          return { orders: [order, ...state.orders] };
        }),
      deleteOrder: (id) =>
        set((state) => ({
          orders: state.orders.filter((o) => o.id !== id),
          expenses: state.expenses.filter((e) => e.orderId !== id),
        })),
      updateOrderStatus: (id, status) =>
        set((state) => ({
          orders: state.orders.map((o) => (o.id === id ? { ...o, order_status: status } : o)),
        })),
      updatePaymentStatus: (id, status) =>
        set((state) => ({
          orders: state.orders.map((o) => (o.id === id ? { ...o, payment_status: status } : o)),
        })),

      // Expenses
      saveExpense: (expense) =>
        set((state) => {
          const index = state.expenses.findIndex((e) => e.id === expense.id);
          if (index >= 0) {
            const next = [...state.expenses];
            next[index] = expense;
            return { expenses: next };
          }
          return { expenses: [expense, ...state.expenses] };
        }),
      deleteExpense: (id) =>
        set((state) => ({
          expenses: state.expenses.filter((e) => e.id !== id),
        })),
      deleteExpensesForOrder: (orderId) =>
        set((state) => ({
          expenses: state.expenses.filter((e) => e.orderId !== orderId),
        })),

      // References
      saveReference: (ref) =>
        set((state) => {
          const index = state.references.findIndex((r) => r.id === ref.id);
          if (index >= 0) {
            const next = [...state.references];
            next[index] = ref;
            return { references: next };
          }
          return { references: [ref, ...state.references] };
        }),
      deleteReference: (id) =>
        set((state) => ({
          references: state.references.filter((r) => r.id !== id),
        })),
      bulkAddReferences: (newRefs) =>
        set((state) => ({
          references: [...newRefs, ...state.references],
        })),

      // Categories
      saveCategory: (category) =>
        set((state) => {
          const index = state.expenseCategories.findIndex((c) => c.id === category.id);
          if (index >= 0) {
            const next = [...state.expenseCategories];
            next[index] = category;
            return { expenseCategories: next };
          }
          return { expenseCategories: [...state.expenseCategories, category] };
        }),
      deleteCategory: (id) =>
        set((state) => ({
          expenseCategories: state.expenseCategories.filter((c) => c.id !== id),
        })),

      // Data operations
      resetToSampleData: () =>
        set({
          orders: seedSampleOrders,
          expenses: seedSampleExpenses,
          references: seedReferences,
          expenseCategories: defaultExpenseCategories,
        }),
      clearAllData: () =>
        set({
          orders: [],
          expenses: [],
          references: [],
          expenseCategories: defaultExpenseCategories,
        }),
      importAllData: (data) =>
        set((state) => ({
          orders: Array.isArray(data.orders) ? data.orders : state.orders,
          expenses: Array.isArray(data.expenses) ? data.expenses : state.expenses,
          references: Array.isArray(data.references) ? data.references : state.references,
          expenseCategories: Array.isArray(data.expenseCategories) ? data.expenseCategories : state.expenseCategories,
        })),
    }),
    {
      name: "ivory-local-admin-v1",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      migrate: (persistedState: any, version: number) => {
        // Handle store migrations if structure changes
        return persistedState;
      },
    }
  )
);
