"use client";

import { Suspense, useState, useEffect, useMemo, useCallback } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import {
  Search,
  Plus,
  LayoutList,
  Kanban,
  RotateCcw,
  Clock,
  AlertTriangle,
  IndianRupee,
  TrendingUp,
  X,
  Trash2,
  Calendar,
  ArrowUpDown,
} from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { OrdersListView } from "@/components/admin/orders-list-view";
import { OrdersBoardView } from "@/components/admin/orders-board-view";
import { OrderModal } from "@/components/admin/order-modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  listOrders,
  saveOrder,
  deleteOrder,
  duplicateOrder,
  listExpenses,
} from "@/lib/local-db";
import { formatINR, cn } from "@/lib/utils";
import type { Order, OrderStatus, PaymentStatus } from "@/types";
import type { Expense } from "@/types/references";

const SOURCES = ["Website", "Instagram", "WhatsApp", "Walk-in", "Other"];
const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: "all", label: "All Statuses" },
  { value: "new", label: "Order received" },
  { value: "making", label: "Making" },
  { value: "out_for_delivery", label: "Out for delivery" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];
const PAYMENT_OPTIONS: { value: string; label: string }[] = [
  { value: "all", label: "All Payments" },
  { value: "paid", label: "Paid" },
  { value: "pending", label: "Pending" },
  { value: "partly_paid", label: "Partly paid" },
  { value: "failed", label: "Failed" },
];

function getLocalDateStr(date: Date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function OrdersPageContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Load orders and expenses
  const [orders, setOrders] = useState<Order[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);

  // Flash message
  const [feedback, setFeedback] = useState<string | null>(null);
  const showFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3000);
  };

  // Modals state
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [deleteConfirmOrder, setDeleteConfirmOrder] = useState<Order | null>(null);

  // View mode: list vs board (stored in localStorage)
  const [viewMode, setViewMode] = useState<"list" | "board">("list");

  useEffect(() => {
    try {
      const savedView = localStorage.getItem("ivory_orders_view");
      if (savedView === "board" || savedView === "list") {
        setViewMode(savedView);
      }
    } catch {}
  }, []);

  const handleSetViewMode = (mode: "list" | "board") => {
    setViewMode(mode);
    try {
      localStorage.setItem("ivory_orders_view", mode);
    } catch {}
  };

  // Filters read from URL params
  const search = searchParams.get("q") || "";
  const statusFilter = searchParams.get("status") || "all";
  const paymentFilter = searchParams.get("payment") || "all";
  const sourceFilter = searchParams.get("source") || "all";
  const monthFilter = searchParams.get("month") || "all";
  const sortBy = searchParams.get("sort") || "delivery_date";

  const refreshData = useCallback(() => {
    setOrders(listOrders());
    setExpenses(listExpenses());
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  // Update URL search query cleanly
  const updateQuery = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (!value || value === "all" || (key === "sort" && value === "delivery_date")) {
        params.delete(key);
      } else {
        params.set(key, value);
      }
      const qs = params.toString();
      router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  const resetFilters = () => {
    router.replace(pathname, { scroll: false });
  };

  // Available months
  const months = useMemo(() => {
    const set = new Set<string>();
    for (const o of orders) {
      if (o.created_at) set.add(o.created_at.slice(0, 7));
    }
    return Array.from(set).sort().reverse();
  }, [orders]);

  const todayStr = useMemo(() => getLocalDateStr(new Date()), []);
  const currentMonthStr = useMemo(() => new Date().toISOString().slice(0, 7), []);

  // Summary strip metrics
  const summary = useMemo(() => {
    let dueToday = 0;
    let overdue = 0;
    let pendingPaymentTotal = 0;
    let thisMonthRevenue = 0;

    for (const o of orders) {
      const isDeliveredOrCancelled =
        o.order_status === "delivered" || o.order_status === "cancelled";

      if (!isDeliveredOrCancelled) {
        if (o.delivery_date === todayStr) {
          dueToday++;
        } else if (o.delivery_date && o.delivery_date < todayStr) {
          overdue++;
        }
      }

      // Pending payment sum
      if (o.order_status !== "cancelled") {
        if (o.payment_status === "pending") {
          pendingPaymentTotal += o.total || 0;
        } else if (o.payment_status === "partly_paid") {
          pendingPaymentTotal += Math.max(0, (o.total || 0) - (o.amount_paid || 0));
        }
      }

      // Revenue this month (non-cancelled)
      if (o.order_status !== "cancelled" && (o.created_at || "").startsWith(currentMonthStr)) {
        thisMonthRevenue += o.total || 0;
      }
    }

    return { dueToday, overdue, pendingPaymentTotal, thisMonthRevenue };
  }, [orders, todayStr, currentMonthStr]);

  // Filtered orders
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (statusFilter !== "all" && o.order_status !== statusFilter) return false;
      if (paymentFilter !== "all" && o.payment_status !== paymentFilter) return false;
      if (sourceFilter !== "all" && (o.source || "Website") !== sourceFilter) return false;
      if (monthFilter !== "all" && !(o.created_at || "").startsWith(monthFilter)) return false;

      if (search.trim()) {
        const q = search.toLowerCase().trim();
        const codeMatch = o.order_code.toLowerCase().includes(q);
        const nameMatch = o.customer_name.toLowerCase().includes(q);
        const phoneMatch = o.customer_phone.includes(q);
        if (!codeMatch && !nameMatch && !phoneMatch) return false;
      }

      return true;
    });
  }, [orders, statusFilter, paymentFilter, sourceFilter, monthFilter, search]);

  // Sorted orders (for flat sort)
  const sortedOrders = useMemo(() => {
    const list = [...filteredOrders];
    if (sortBy === "newest") {
      list.sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));
    } else if (sortBy === "total") {
      list.sort((a, b) => (b.total || 0) - (a.total || 0));
    } else {
      // delivery_date
      list.sort((a, b) => {
        const da = a.delivery_date || "9999-12-31";
        const db = b.delivery_date || "9999-12-31";
        return da.localeCompare(db);
      });
    }
    return list;
  }, [filteredOrders, sortBy]);

  // Handlers for quick actions
  const handleUpdateStatus = (order: Order, newStatus: OrderStatus) => {
    const updated: Order = { ...order, order_status: newStatus };
    saveOrder(updated);
    refreshData();
    showFeedback(`Order #${order.order_code} status updated`);
  };

  const handleUpdatePaymentStatus = (order: Order, newPaymentStatus: PaymentStatus) => {
    const amountPaid = newPaymentStatus === "paid" ? order.total : newPaymentStatus === "pending" ? 0 : order.amount_paid;
    const updated: Order = { ...order, payment_status: newPaymentStatus, amount_paid: amountPaid };
    saveOrder(updated);
    refreshData();
    showFeedback(`Order #${order.order_code} payment set to ${newPaymentStatus}`);
  };

  const handleDuplicateOrder = (order: Order) => {
    const duplicated = duplicateOrder(order);
    refreshData();
    showFeedback(`Duplicated as new order #${duplicated.order_code}`);
  };

  const handleDeleteConfirm = () => {
    if (!deleteConfirmOrder) return;
    deleteOrder(deleteConfirmOrder.id);
    refreshData();
    showFeedback(`Order #${deleteConfirmOrder.order_code} deleted`);
    setDeleteConfirmOrder(null);
  };

  const queryString = searchParams.toString();
  const hasActiveFilters =
    Boolean(search) ||
    statusFilter !== "all" ||
    paymentFilter !== "all" ||
    sourceFilter !== "all" ||
    monthFilter !== "all" ||
    sortBy !== "delivery_date";

  return (
    <div className="space-y-6">
      {/* Top action bar: Title + View Toggle + New Order */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl text-text">Orders</h1>
          <p className="mt-1 text-sm text-text-muted">
            Manage deliveries, customer commissions, statuses and profits.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* List / Board Toggle */}
          <div className="flex items-center rounded-2xl bg-ivory p-1 border border-border">
            <button
              type="button"
              onClick={() => handleSetViewMode("list")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition",
                viewMode === "list"
                  ? "bg-surface text-text shadow-xs"
                  : "text-text-muted hover:text-text"
              )}
              aria-label="List view"
            >
              <LayoutList className="h-4 w-4" />
              <span>List</span>
            </button>
            <button
              type="button"
              onClick={() => handleSetViewMode("board")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition",
                viewMode === "board"
                  ? "bg-surface text-text shadow-xs"
                  : "text-text-muted hover:text-text"
              )}
              aria-label="Board view"
            >
              <Kanban className="h-4 w-4" />
              <span>Board</span>
            </button>
          </div>

          <Button
            onClick={() => {
              setEditingOrder(null);
              setOrderModalOpen(true);
            }}
            className="gap-2"
          >
            <Plus className="h-4 w-4" /> New Order
          </Button>
        </div>
      </div>

      {feedback && (
        <div className="rounded-2xl bg-sage-soft border border-sage/30 p-3.5 text-sm text-sage font-medium animate-in fade-in flex items-center justify-between">
          <span>{feedback}</span>
          <button onClick={() => setFeedback(null)} className="text-sage hover:opacity-70">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Summary strip above list */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {/* Due Today */}
        <div className="card-soft rounded-3xl p-4 border border-border bg-surface">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-text-muted">Due today</span>
            <div className="grid h-8 w-8 place-items-center rounded-xl bg-sage-soft text-sage border border-sage/20">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 font-sans text-2xl font-semibold text-text lining-nums tabular-nums">
            {summary.dueToday}
          </p>
        </div>

        {/* Overdue */}
        <div className="card-soft rounded-3xl p-4 border border-border bg-surface">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-text-muted">Overdue</span>
            <div className="grid h-8 w-8 place-items-center rounded-xl bg-rose-50 text-terracotta border border-terracotta/20">
              <AlertTriangle className="h-4 w-4" />
            </div>
          </div>
          <p
            className={cn(
              "mt-2 font-sans text-2xl font-semibold lining-nums tabular-nums",
              summary.overdue > 0 ? "text-terracotta" : "text-text"
            )}
          >
            {summary.overdue}
          </p>
        </div>

        {/* Pending Payments */}
        <div className="card-soft rounded-3xl p-4 border border-border bg-surface">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-text-muted">Pending payments</span>
            <div className="grid h-8 w-8 place-items-center rounded-xl bg-amber-50 text-amber-900 border border-amber-300">
              <IndianRupee className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 font-sans text-2xl font-semibold text-text lining-nums tabular-nums">
            {formatINR(summary.pendingPaymentTotal)}
          </p>
        </div>

        {/* This Month Revenue */}
        <div className="card-soft rounded-3xl p-4 border border-border bg-surface">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-text-muted">This month revenue</span>
            <div className="grid h-8 w-8 place-items-center rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 font-sans text-2xl font-semibold text-sage lining-nums tabular-nums">
            {formatINR(summary.thisMonthRevenue)}
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="card-soft rounded-3xl bg-surface border border-border p-4 flex flex-wrap items-center gap-3">
        {/* Search Input */}
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
          <Input
            type="search"
            placeholder="Search by customer, phone or #IV..."
            value={search}
            onChange={(e) => updateQuery("q", e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Status Filter */}
        <select
          value={statusFilter}
          onChange={(e) => updateQuery("status", e.target.value)}
          className="rounded-2xl border border-border bg-surface px-3 py-2 text-xs font-medium text-text focus:border-sage focus:outline-none"
          aria-label="Filter by order status"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        {/* Payment Status Filter */}
        <select
          value={paymentFilter}
          onChange={(e) => updateQuery("payment", e.target.value)}
          className="rounded-2xl border border-border bg-surface px-3 py-2 text-xs font-medium text-text focus:border-sage focus:outline-none"
          aria-label="Filter by payment status"
        >
          {PAYMENT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        {/* Source Filter */}
        <select
          value={sourceFilter}
          onChange={(e) => updateQuery("source", e.target.value)}
          className="rounded-2xl border border-border bg-surface px-3 py-2 text-xs font-medium text-text focus:border-sage focus:outline-none"
          aria-label="Filter by source"
        >
          <option value="all">All Sources</option>
          {SOURCES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        {/* Month Filter */}
        <select
          value={monthFilter}
          onChange={(e) => updateQuery("month", e.target.value)}
          className="rounded-2xl border border-border bg-surface px-3 py-2 text-xs font-medium text-text focus:border-sage focus:outline-none"
          aria-label="Filter by month"
        >
          <option value="all">All Months</option>
          {months.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>

        {/* Sort By Dropdown (Turns off grouping when not sorting by delivery date) */}
        <div className="flex items-center gap-1.5 border-l border-border pl-3">
          <ArrowUpDown className="h-3.5 w-3.5 text-text-muted shrink-0" />
          <select
            value={sortBy}
            onChange={(e) => updateQuery("sort", e.target.value)}
            className="rounded-2xl border border-border bg-surface px-3 py-2 text-xs font-medium text-text focus:border-sage focus:outline-none"
            aria-label="Sort orders"
          >
            <option value="delivery_date">Sort by: Delivery date (Grouped)</option>
            <option value="newest">Sort by: Newest first</option>
            <option value="total">Sort by: Highest total</option>
          </select>
        </div>

        {/* Reset button */}
        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-text underline font-medium ml-auto"
          >
            <RotateCcw className="h-3 w-3" /> Reset filters
          </button>
        )}
      </div>

      {/* Main View: List or Board */}
      {viewMode === "list" ? (
        <OrdersListView
          orders={sortedOrders}
          expenses={expenses}
          search={search}
          onSearchChange={(v) => updateQuery("q", v)}
          statusFilter={statusFilter}
          onStatusFilterChange={(v) => updateQuery("status", v)}
          paymentFilter={paymentFilter}
          onPaymentFilterChange={(v) => updateQuery("payment", v)}
          sourceFilter={sourceFilter}
          onSourceFilterChange={(v) => updateQuery("source", v)}
          monthFilter={monthFilter}
          onMonthFilterChange={(v) => updateQuery("month", v)}
          sortBy={sortBy}
          onSortByChange={(v) => updateQuery("sort", v)}
          queryString={queryString}
          onUpdateStatus={handleUpdateStatus}
          onUpdatePaymentStatus={handleUpdatePaymentStatus}
          onEditOrder={(o) => {
            setEditingOrder(o);
            setOrderModalOpen(true);
          }}
          onDuplicateOrder={handleDuplicateOrder}
          onDeleteOrder={(o) => setDeleteConfirmOrder(o)}
        />
      ) : (
        <OrdersBoardView
          orders={sortedOrders}
          queryString={queryString}
          onStatusChange={handleUpdateStatus}
        />
      )}

      {/* Order Modal (New / Edit) */}
      {orderModalOpen && (
        <OrderModal
          order={editingOrder}
          onClose={() => {
            setOrderModalOpen(false);
            setEditingOrder(null);
          }}
          onSaved={(saved) => {
            refreshData();
            setOrderModalOpen(false);
            setEditingOrder(null);
            showFeedback(`Order #${saved.order_code} saved`);
          }}
        />
      )}

      {/* Delete Confirmation Dialog */}
      {deleteConfirmOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brown/70 p-4 backdrop-blur-sm animate-in fade-in">
          <div className="card-soft w-full max-w-md p-6 space-y-4 rounded-3xl bg-surface border border-border shadow-lift">
            <div className="flex items-center gap-3 text-terracotta">
              <div className="grid h-10 w-10 place-items-center rounded-2xl bg-rose-50 border border-terracotta/30">
                <Trash2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-serif text-xl font-medium text-text">
                  Delete order #{deleteConfirmOrder.order_code}?
                </h3>
                <p className="text-xs text-text-muted">
                  Customer: {deleteConfirmOrder.customer_name} ({deleteConfirmOrder.customer_phone})
                </p>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-text-muted border-t border-b border-border py-3">
              This will permanently delete order <strong className="text-text">#{deleteConfirmOrder.order_code}</strong> and any expenses linked to it. This action cannot be undone.
            </p>

            <div className="flex justify-end gap-3 pt-2">
              <Button
                variant="ghost"
                onClick={() => setDeleteConfirmOrder(null)}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleDeleteConfirm}
              >
                Delete order
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function OrdersPage() {
  return (
    <AdminShell activeTab="orders">
      <Suspense
        fallback={
          <div className="grid min-h-[400px] place-items-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-sage border-t-transparent" />
          </div>
        }
      >
        <OrdersPageContent />
      </Suspense>
    </AdminShell>
  );
}
