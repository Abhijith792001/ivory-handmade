import type { DesignReference, Expense, ExpenseCategory, Order } from "@/types";
import { useLocalStore } from "@/store/local-store";
import { seedReferences } from "@/lib/local-seed";

/**
 * Storage abstraction layer.
 * All admin and client data operations go through this module.
 * In the future, this can be swapped with Supabase calls without altering UI code.
 */

export async function listOrders(): Promise<Order[]> {
  return useLocalStore.getState().orders;
}

export async function getOrder(id: string): Promise<Order | null> {
  const orders = useLocalStore.getState().orders;
  return orders.find((o) => o.id === id || o.order_code === id) || null;
}

export async function saveOrder(order: Order): Promise<void> {
  useLocalStore.getState().saveOrder(order);
}

export async function deleteOrder(id: string): Promise<void> {
  useLocalStore.getState().deleteOrder(id);
}

export async function updateOrderStatus(id: string, status: Order["order_status"]): Promise<void> {
  useLocalStore.getState().updateOrderStatus(id, status);
}

export async function updatePaymentStatus(id: string, status: Order["payment_status"]): Promise<void> {
  useLocalStore.getState().updatePaymentStatus(id, status);
}

// ── Expenses ──

export async function listExpenses(): Promise<Expense[]> {
  return useLocalStore.getState().expenses;
}

export async function listExpensesForOrder(orderId: string): Promise<Expense[]> {
  return useLocalStore.getState().expenses.filter((e) => e.orderId === orderId);
}

export async function saveExpense(expense: Expense): Promise<void> {
  useLocalStore.getState().saveExpense(expense);
}

export async function deleteExpense(id: string): Promise<void> {
  useLocalStore.getState().deleteExpense(id);
}

export async function listExpenseCategories(): Promise<ExpenseCategory[]> {
  return useLocalStore.getState().expenseCategories;
}

export async function saveExpenseCategory(cat: ExpenseCategory): Promise<void> {
  useLocalStore.getState().saveCategory(cat);
}

export async function deleteExpenseCategory(id: string): Promise<void> {
  useLocalStore.getState().deleteCategory(id);
}

// ── References ──

export async function listReferences(): Promise<DesignReference[]> {
  if (typeof window === "undefined") {
    return seedReferences;
  }
  return useLocalStore.getState().references;
}

export async function getReference(slugOrId: string): Promise<DesignReference | null> {
  const refs = await listReferences();
  return refs.find((r) => r.slug === slugOrId || r.id === slugOrId) || null;
}

export async function saveReference(ref: DesignReference): Promise<void> {
  useLocalStore.getState().saveReference(ref);
}

export async function deleteReference(id: string): Promise<void> {
  useLocalStore.getState().deleteReference(id);
}

export async function bulkAddReferences(refs: DesignReference[]): Promise<void> {
  useLocalStore.getState().bulkAddReferences(refs);
}

// ── Data Management ──

export function exportAllDataJson(): string {
  const state = useLocalStore.getState();
  const payload = {
    exportedAt: new Date().toISOString(),
    version: 1,
    orders: state.orders,
    expenses: state.expenses,
    references: state.references,
    expenseCategories: state.expenseCategories,
  };
  return JSON.stringify(payload, null, 2);
}

export function importAllDataJson(jsonStr: string): { success: boolean; message?: string } {
  try {
    const parsed = JSON.parse(jsonStr);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { success: false, message: "Invalid JSON backup format" };
    }
    useLocalStore.getState().importAllData(parsed);
    return { success: true };
  } catch (err: any) {
    return { success: false, message: err?.message || "Invalid JSON file" };
  }
}

export function resetToSampleData(): void {
  useLocalStore.getState().resetToSampleData();
}

export function clearAllData(): void {
  useLocalStore.getState().clearAllData();
}
