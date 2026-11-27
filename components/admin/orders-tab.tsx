"use client";

import { useState, useMemo } from "react";
import {
  Search,
  Plus,
  Trash2,
  Edit2,
  ChevronDown,
  ChevronUp,
  MessageCircle,
  Receipt,
  Copy,
  Sparkles,
  ExternalLink,
  Upload,
  X,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  listOrders,
  saveOrder,
  deleteOrder,
  listExpenses,
  saveExpense,
  deleteExpense,
  copyExpensesFromOrder,
  listExpenseCategories,
  listReferences,
  saveReference,
} from "@/lib/local-db";
import { formatINR, formatDate } from "@/lib/utils";
import { waLink } from "@/lib/whatsapp";
import type { Order, CartItem, OrderStatus, PaymentStatus } from "@/types";
import type { Expense, ExpenseCategory, DesignReference } from "@/types/references";

const STATUS_COLORS: Record<string, string> = {
  new: "bg-amber-100 text-amber-900 border-amber-300",
  making: "bg-sage-soft text-sage border-sage/30",
  out_for_delivery: "bg-blue-50 text-blue-900 border-blue-200",
  delivered: "bg-emerald-50 text-emerald-900 border-emerald-300",
  cancelled: "bg-rose-50 text-terracotta border-terracotta/30",
};

const STATUS_LABELS: Record<string, string> = {
  new: "Order received",
  making: "Making",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const SOURCES = ["Website", "Instagram", "WhatsApp", "Walk-in", "Other"];
const PAYMENT_METHODS = ["Cash", "UPI", "Razorpay", "WhatsApp"];
const PAYMENT_STATUSES = ["pending", "paid", "failed", "whatsapp"];

interface OrdersTabProps {
  initialSelectedOrderId?: string | null;
}

export function OrdersTab({ initialSelectedOrderId }: OrdersTabProps) {
  const [orders, setOrders] = useState<Order[]>(() => listOrders());
  const [expenses, setExpenses] = useState<Expense[]>(() => listExpenses());
  const categories = listExpenseCategories();
  const references = listReferences();

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [monthFilter, setMonthFilter] = useState("all");

  // Expanded order detail
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(
    initialSelectedOrderId || null
  );

  // New / Edit Order Modal
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);

  // Add Expense Modal
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [targetOrderIdForExpense, setTargetOrderIdForExpense] = useState<string | null>(null);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  // Copy expense modal
  const [copyModalOpen, setCopyModalOpen] = useState(false);
  const [copyTargetOrderId, setCopyTargetOrderId] = useState<string | null>(null);
  const [copySourceOrderId, setCopySourceOrderId] = useState<string>("");

  // Notification / Alert
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const showFeedback = (msg: string) => {
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(null), 3000);
  };

  const refreshData = () => {
    setOrders(listOrders());
    setExpenses(listExpenses());
  };

  // Expenses map by orderId
  const expensesByOrder = useMemo(() => {
    const map = new Map<string, Expense[]>();
    for (const exp of expenses) {
      if (exp.orderId) {
        const arr = map.get(exp.orderId) || [];
        arr.push(exp);
        map.set(exp.orderId, arr);
      }
    }
    return map;
  }, [expenses]);

  // Months available
  const months = useMemo(() => {
    const set = new Set<string>();
    for (const o of orders) {
      if (o.created_at) set.add(o.created_at.slice(0, 7));
    }
    return Array.from(set).sort().reverse();
  }, [orders]);

  // Filtered orders
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (statusFilter !== "all" && o.order_status !== statusFilter) return false;
      if (sourceFilter !== "all" && (o.source || "Website") !== sourceFilter) return false;
      if (monthFilter !== "all" && !(o.created_at || "").startsWith(monthFilter)) return false;

      if (search.trim()) {
        const q = search.toLowerCase().trim();
        const inCode = o.order_code.toLowerCase().includes(q);
        const inName = o.customer_name.toLowerCase().includes(q);
        const inPhone = o.customer_phone.includes(q);
        if (!inCode && !inName && !inPhone) return false;
      }

      return true;
    });
  }, [orders, statusFilter, sourceFilter, monthFilter, search]);

  // Handle order deletion
  const handleDeleteOrder = (id: string, code: string) => {
    if (confirm(`Are you sure you want to delete order #${code}? This will also delete its linked expenses.`)) {
      deleteOrder(id);
      refreshData();
      showFeedback(`Order #${code} deleted`);
    }
  };

  // Update order status directly
  const handleUpdateStatus = (order: Order, newStatus: OrderStatus) => {
    const updated: Order = { ...order, order_status: newStatus };
    saveOrder(updated);
    refreshData();
    showFeedback(`Order #${order.order_code} status set to ${STATUS_LABELS[newStatus]}`);
  };

  // Create Reference from Delivered Order
  const handleAddToReferences = (order: Order) => {
    const firstItem = order.items[0];
    const title = firstItem ? `${firstItem.name} (Custom Design)` : `Custom Commission #${order.order_code}`;
    const slug = `custom-${order.order_code.toLowerCase()}-${Date.now().toString(36)}`;

    const newRef: DesignReference = {
      id: "ref-" + Math.random().toString(36).slice(2, 9),
      title,
      slug,
      category: "Frames",
      images: ["/images/products/botanical-pressed-leaf-frame.jpg"],
      description: `Bespoke custom piece crafted for order #${order.order_code}. Customer photos remain private.`,
      price: order.total,
      priceIsStarting: true,
      occasionTags: ["anniversary", "wedding"],
      leadDays: 3,
      isActive: false, // Inactive draft by default as required
      isFeatured: false,
      isPastOrder: true,
      sortOrder: 50,
      customisableFields: [
        { id: "f-names", name: "Names / Inscription", type: "text", required: false },
      ],
      createdAt: new Date().toISOString(),
    };

    saveReference(newRef);
    showFeedback(`Created draft reference: "${title}". You can activate it in the References tab.`);
  };

  return (
    <div className="space-y-6">
      {/* Top action bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl text-text">Orders Management</h1>
          <p className="mt-1 text-sm text-text-muted">
            Track website, WhatsApp and manual orders and monitor job expenses.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingOrder(null);
            setOrderModalOpen(true);
          }}
          className="gap-2"
        >
          <Plus className="h-4 w-4" /> New Manual Order
        </Button>
      </div>

      {feedbackMsg && (
        <div className="rounded-xl bg-sage-soft border border-sage/30 p-3 text-sm text-sage font-medium animate-in fade-in">
          {feedbackMsg}
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="card-soft flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
          <Input
            type="search"
            placeholder="Search by customer, phone or #IV..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-border bg-surface px-3 py-2 text-sm text-text focus:border-sage focus:outline-none"
          aria-label="Filter by order status"
        >
          <option value="all">All Statuses</option>
          {Object.entries(STATUS_LABELS).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>

        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          className="rounded-xl border border-border bg-surface px-3 py-2 text-sm text-text focus:border-sage focus:outline-none"
          aria-label="Filter by source"
        >
          <option value="all">All Sources</option>
          {SOURCES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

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

        {(statusFilter !== "all" || sourceFilter !== "all" || monthFilter !== "all" || search) && (
          <button
            onClick={() => {
              setStatusFilter("all");
              setSourceFilter("all");
              setMonthFilter("all");
              setSearch("");
            }}
            className="text-xs text-text-muted underline hover:text-text font-medium"
          >
            Reset
          </button>
        )}
      </div>

      {/* Orders List */}
      <div className="space-y-4">
        {filteredOrders.length === 0 ? (
          <div className="card-soft py-16 text-center">
            <p className="font-serif text-xl text-text">No orders match your filters</p>
            <p className="mt-1 text-sm text-text-muted">Try clearing the search or filter criteria.</p>
          </div>
        ) : (
          filteredOrders.map((order) => {
            const isExpanded = expandedOrderId === order.id;
            const orderExpenses = expensesByOrder.get(order.id) || [];
            const totalCost = orderExpenses.reduce((s, e) => s + e.amount * e.quantity, 0);
            const profit = order.total - totalCost;
            const margin = order.total > 0 ? (profit / order.total) * 100 : 0;

            return (
              <div
                key={order.id}
                className="card-soft overflow-hidden transition-all duration-200"
              >
                {/* Order Summary Row */}
                <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                  <div className="flex items-start gap-4">
                    <button
                      onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                      className="mt-1 grid h-8 w-8 place-items-center rounded-full bg-ivory text-text hover:bg-ivory-deep border border-border"
                      aria-label={isExpanded ? "Collapse" : "Expand"}
                    >
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-sans text-lg font-semibold text-text tabular-nums">
                          #{order.order_code}
                        </span>
                        {order.is_sample && (
                          <span className="rounded-full bg-ivory px-2 py-0.5 text-[11px] font-medium text-text-muted border border-border">
                            Sample
                          </span>
                        )}
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold border ${
                            STATUS_COLORS[order.order_status] || "bg-ivory text-text border-border"
                          }`}
                        >
                          {STATUS_LABELS[order.order_status] || order.order_status}
                        </span>
                        <span className="rounded-full bg-ivory px-2 py-0.5 text-xs font-medium text-text-muted border border-border">
                          {order.source || "Website"}
                        </span>
                      </div>

                      <p className="mt-1 text-sm text-text font-medium">
                        {order.customer_name} ·{" "}
                        <span className="text-text-muted font-normal">{order.customer_phone}</span>
                      </p>

                      <p className="text-xs text-text-muted">
                        Delivery {formatDate(order.delivery_date)} · {order.time_slot}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-3 sm:border-t-0 sm:pt-0 sm:text-right">
                    <div>
                      <p className="font-sans text-xl font-semibold text-text tabular-nums">
                        {formatINR(order.total)}
                      </p>
                      <p
                        className={`text-xs font-semibold tabular-nums ${
                          profit >= 0 ? "text-sage" : "text-terracotta"
                        }`}
                      >
                        Profit {formatINR(profit)} ({margin.toFixed(0)}%)
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <a
                        href={waLink(
                          `Hi ${order.customer_name}! Updating you regarding your Ivory order #${order.order_code}.`,
                          order.customer_phone
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="grid h-9 w-9 place-items-center rounded-xl bg-sage-soft text-sage hover:bg-sage hover:text-on-sage transition"
                        title="Message on WhatsApp"
                      >
                        <MessageCircle className="h-4 w-4" />
                      </a>

                      <button
                        onClick={() => {
                          setEditingOrder(order);
                          setOrderModalOpen(true);
                        }}
                        className="grid h-9 w-9 place-items-center rounded-xl bg-ivory text-text hover:bg-ivory-deep border border-border transition"
                        title="Edit order"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>

                      <button
                        onClick={() => handleDeleteOrder(order.id, order.order_code)}
                        className="grid h-9 w-9 place-items-center rounded-xl bg-ivory text-destructive hover:bg-rose-50 border border-border transition"
                        title="Delete order"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Expanded Details Section */}
                {isExpanded && (
                  <div className="border-t border-border bg-ivory p-4 sm:p-6 space-y-6">
                    {/* Customer Info & Status Switcher */}
                    <div className="grid gap-4 sm:grid-cols-3">
                      <div>
                        <span className="text-[11px] font-medium uppercase tracking-wider text-text-muted">
                          Delivery Address
                        </span>
                        <p className="mt-1 text-sm text-text font-medium">
                          {order.address_line}
                          {order.landmark && `, near ${order.landmark}`}
                        </p>
                        <p className="text-sm text-text-muted">
                          {order.city} - {order.pincode}
                        </p>
                        {order.gift_message && (
                          <div className="mt-2 rounded-lg bg-surface border border-border p-2.5 text-xs italic text-text">
                            Gift note: &quot;{order.gift_message}&quot;
                          </div>
                        )}
                      </div>

                      <div>
                        <span className="text-[11px] font-medium uppercase tracking-wider text-text-muted">
                          Payment Details
                        </span>
                        <p className="mt-1 text-sm text-text font-medium">
                          Method: {order.payment_method || "WhatsApp"}
                        </p>
                        <p className="text-sm text-text-muted">
                          Status: <span className="capitalize">{order.payment_status}</span>
                        </p>
                        <p className="text-xs text-text-muted mt-1">
                          Created: {order.created_at?.slice(0, 10)}
                        </p>
                      </div>

                      <div>
                        <span className="text-[11px] font-medium uppercase tracking-wider text-text-muted">
                          Update Order Status
                        </span>
                        <select
                          value={order.order_status}
                          onChange={(e) => handleUpdateStatus(order, e.target.value as OrderStatus)}
                          className="mt-1.5 w-full rounded-xl border border-border bg-surface p-2 text-sm text-text focus:border-sage focus:outline-none"
                        >
                          {Object.entries(STATUS_LABELS).map(([k, label]) => (
                            <option key={k} value={k}>
                              {label}
                            </option>
                          ))}
                        </select>

                        {order.order_status === "delivered" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleAddToReferences(order)}
                            className="mt-3 w-full gap-1.5 text-xs"
                          >
                            <Sparkles className="h-3.5 w-3.5 text-sage" />
                            <span>Add to References (Draft)</span>
                          </Button>
                        )}
                      </div>
                    </div>

                    {/* Order Line Items */}
                    <div>
                      <span className="text-[11px] font-medium uppercase tracking-wider text-text-muted">
                        Ordered Items
                      </span>
                      <div className="mt-2 divide-y divide-border rounded-2xl bg-surface border border-border p-4">
                        {order.items.map((item, idx) => (
                          <div key={idx} className="flex items-center justify-between py-2.5">
                            <div className="flex items-center gap-3">
                              {(item as any).image && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={(item as any).image}
                                  alt=""
                                  className="h-12 w-12 rounded-lg object-cover border border-border"
                                />
                              )}
                              <div>
                                <p className="text-sm font-medium text-text">
                                  {item.name} × {item.quantity}
                                </p>
                                {item.kind === "reference" && (item as any).customValues && (
                                  <p className="text-xs text-text-muted">
                                    {Object.entries((item as any).customValues)
                                      .map(([k, v]) => `${k}: ${v}`)
                                      .join(" · ")}
                                  </p>
                                )}
                              </div>
                            </div>
                            <span className="text-sm font-semibold text-text tabular-nums">
                              {formatINR(item.unitPrice * item.quantity)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Expenses & Profit Section */}
                    <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5 space-y-4">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <h2 className="font-serif text-lg text-text flex items-center gap-2">
                            <Receipt className="h-4 w-4 text-sage" />
                            <span>Job Expenses & Profit</span>
                          </h2>
                          <p className="text-xs text-text-muted">
                            Raw materials, frames, printing and packaging allocated to this order.
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setCopyTargetOrderId(order.id);
                              setCopyModalOpen(true);
                            }}
                            className="gap-1.5 text-xs"
                          >
                            <Copy className="h-3.5 w-3.5" /> Copy from previous order
                          </Button>

                          <Button
                            size="sm"
                            onClick={() => {
                              setTargetOrderIdForExpense(order.id);
                              setEditingExpense(null);
                              setExpenseModalOpen(true);
                            }}
                            className="gap-1.5 text-xs"
                          >
                            <Plus className="h-3.5 w-3.5" /> Add Expense
                          </Button>
                        </div>
                      </div>

                      {/* Profit Summary Card */}
                      <div className="grid grid-cols-3 gap-3 rounded-xl bg-ivory border border-border p-3 text-center sm:p-4">
                        <div>
                          <span className="text-[11px] uppercase tracking-wider text-text-muted font-medium">
                            Order Total
                          </span>
                          <p className="font-sans text-lg font-semibold text-text tabular-nums sm:text-xl">
                            {formatINR(order.total)}
                          </p>
                        </div>
                        <div>
                          <span className="text-[11px] uppercase tracking-wider text-text-muted font-medium">
                            Total Expenses
                          </span>
                          <p className="font-sans text-lg font-semibold text-text tabular-nums sm:text-xl">
                            {formatINR(totalCost)}
                          </p>
                        </div>
                        <div>
                          <span className="text-[11px] uppercase tracking-wider text-text-muted font-medium">
                            Net Margin
                          </span>
                          <p
                            className={`font-sans text-lg font-semibold tabular-nums sm:text-xl ${
                              profit >= 0 ? "text-sage" : "text-terracotta"
                            }`}
                          >
                            {formatINR(profit)} ({margin.toFixed(0)}%)
                          </p>
                        </div>
                      </div>

                      {/* Expenses List */}
                      {orderExpenses.length === 0 ? (
                        <p className="py-4 text-center text-xs text-text-muted italic">
                          No expenses recorded for this order yet. Click &quot;Add Expense&quot; to log material costs.
                        </p>
                      ) : (
                        <div className="divide-y divide-border">
                          {orderExpenses.map((exp) => (
                            <div
                              key={exp.id}
                              className="flex items-center justify-between py-2 text-xs sm:text-sm"
                            >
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
                                      className="h-8 w-8 rounded object-cover border border-border"
                                    />
                                  </a>
                                )}
                                <div>
                                  <span className="font-medium text-text">
                                    [{exp.category}] {exp.description}
                                  </span>
                                  <p className="text-[11px] text-text-muted tabular-nums">
                                    {formatINR(exp.amount)} × {exp.quantity} · {exp.spentOn}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-3">
                                <span className="font-semibold text-text tabular-nums">
                                  {formatINR(exp.amount * exp.quantity)}
                                </span>
                                <button
                                  onClick={() => {
                                    deleteExpense(exp.id);
                                    refreshData();
                                  }}
                                  className="text-text-muted hover:text-destructive"
                                  title="Delete expense"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Manual New / Edit Order Modal */}
      {orderModalOpen && (
        <OrderFormModal
          order={editingOrder}
          onClose={() => setOrderModalOpen(false)}
          onSaved={() => {
            setOrderModalOpen(false);
            refreshData();
            showFeedback("Order saved successfully");
          }}
        />
      )}

      {/* Add / Edit Expense Modal */}
      {expenseModalOpen && targetOrderIdForExpense && (
        <ExpenseFormModal
          orderId={targetOrderIdForExpense}
          expense={editingExpense}
          onClose={() => setExpenseModalOpen(false)}
          onSaved={() => {
            setExpenseModalOpen(false);
            refreshData();
            showFeedback("Expense added successfully");
          }}
        />
      )}

      {/* Copy Expenses from previous order modal */}
      {copyModalOpen && copyTargetOrderId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brown/60 p-4 backdrop-blur-sm">
          <div className="card-soft w-full max-w-md p-6 space-y-4">
            <h3 className="font-serif text-xl text-brown">Copy Expenses</h3>
            <p className="text-sm text-muted">
              Select an existing order to clone its expense line items into this order.
            </p>

            <select
              value={copySourceOrderId}
              onChange={(e) => setCopySourceOrderId(e.target.value)}
              className="w-full rounded-xl border border-brown/20 bg-ivory p-2.5 text-sm text-brown focus:border-sage-dark focus:outline-none"
            >
              <option value="">Select source order...</option>
              {orders
                .filter((o) => o.id !== copyTargetOrderId)
                .map((o) => {
                  const count = (expensesByOrder.get(o.id) || []).length;
                  return (
                    <option key={o.id} value={o.id}>
                      #{o.order_code} - {o.customer_name} ({count} expenses)
                    </option>
                  );
                })}
            </select>

            <div className="flex justify-end gap-3 pt-2">
              <Button variant="ghost" onClick={() => setCopyModalOpen(false)}>
                Cancel
              </Button>
              <Button
                disabled={!copySourceOrderId}
                onClick={() => {
                  copyExpensesFromOrder(copyTargetOrderId, copySourceOrderId);
                  setCopyModalOpen(false);
                  refreshData();
                  showFeedback("Expenses copied successfully");
                }}
              >
                Copy Expenses
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Manual Order Form Modal ─────────────────────────────────────
function OrderFormModal({
  order,
  onClose,
  onSaved,
}: {
  order: Order | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const references = listReferences();
  const [form, setForm] = useState({
    customer_name: order?.customer_name || "",
    customer_phone: order?.customer_phone || "",
    customer_email: order?.customer_email || "",
    address_line: order?.address_line || "",
    city: order?.city || "Kochi",
    pincode: order?.pincode || "682024",
    delivery_date: order?.delivery_date || new Date().toISOString().slice(0, 10),
    time_slot: order?.time_slot || "10 AM – 1 PM",
    gift_message: order?.gift_message || "",
    source: order?.source || "Walk-in",
    payment_method: order?.payment_method || "Cash",
    payment_status: order?.payment_status || "paid",
    order_status: order?.order_status || "new",
    delivery_fee: order?.delivery_fee || 0,
  });

  const [items, setItems] = useState<CartItem[]>(
    order?.items || [
      {
        kind: "reference",
        key: "custom-1",
        referenceId: "ref-1",
        slug: "custom",
        name: "Custom Framing Item",
        unitPrice: 1200,
        quantity: 1,
      },
    ]
  );

  const addItemRow = () => {
    setItems((prev) => [
      ...prev,
      {
        kind: "reference",
        key: `custom-${Date.now()}`,
        referenceId: "ref-custom",
        slug: "custom",
        name: "Custom Handcrafted Gift",
        unitPrice: 500,
        quantity: 1,
      },
    ]);
  };

  const removeItemRow = (idx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateItemRow = (idx: number, updates: Partial<CartItem>) => {
    setItems((prev) =>
      prev.map((it, i) => (i === idx ? ({ ...it, ...updates } as CartItem) : it))
    );
  };

  const subtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const total = subtotal + Number(form.delivery_fee || 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const orderCode =
      order?.order_code || `IV-${Math.floor(100000 + Math.random() * 900000)}`;

    const newOrder: Order = {
      id: order?.id || `ord-${Date.now()}`,
      order_code: orderCode,
      ...form,
      items,
      subtotal,
      delivery_fee: Number(form.delivery_fee || 0),
      total,
      payment_method: form.payment_method,
      payment_status: form.payment_status as PaymentStatus,
      order_status: form.order_status as OrderStatus,
      created_at: order?.created_at || new Date().toISOString(),
    };

    saveOrder(newOrder);
    onSaved();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-brown/70 p-4 backdrop-blur-sm overflow-y-auto">
      <div className="card-soft w-full max-w-2xl my-8 p-6 space-y-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-brown/10 pb-4">
          <h2 className="font-serif text-2xl text-brown">
            {order ? `Edit Order #${order.order_code}` : "New Manual Order"}
          </h2>
          <button onClick={onClose} className="text-muted hover:text-brown">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Customer Details */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>Customer Name *</Label>
              <Input
                required
                value={form.customer_name}
                onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
              />
            </div>
            <div>
              <Label>Phone Number *</Label>
              <Input
                required
                value={form.customer_phone}
                onChange={(e) => setForm({ ...form, customer_phone: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <Label>Delivery Address *</Label>
              <Input
                required
                value={form.address_line}
                onChange={(e) => setForm({ ...form, address_line: e.target.value })}
              />
            </div>
            <div>
              <Label>City</Label>
              <Input
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              />
            </div>
            <div>
              <Label>Pincode</Label>
              <Input
                value={form.pincode}
                onChange={(e) => setForm({ ...form, pincode: e.target.value })}
              />
            </div>
          </div>

          {/* Delivery & Source */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <Label>Delivery Date</Label>
              <Input
                type="date"
                value={form.delivery_date}
                onChange={(e) => setForm({ ...form, delivery_date: e.target.value })}
              />
            </div>
            <div>
              <Label>Time Slot</Label>
              <select
                value={form.time_slot}
                onChange={(e) => setForm({ ...form, time_slot: e.target.value })}
                className="w-full rounded-xl border border-brown/20 bg-ivory p-2 text-sm text-brown"
              >
                <option value="10 AM – 1 PM">10 AM – 1 PM</option>
                <option value="1 PM – 4 PM">1 PM – 4 PM</option>
                <option value="4 PM – 7 PM">4 PM – 7 PM</option>
                <option value="7 PM – 9 PM">7 PM – 9 PM</option>
              </select>
            </div>
            <div>
              <Label>Order Source</Label>
              <select
                value={form.source}
                onChange={(e) => setForm({ ...form, source: e.target.value })}
                className="w-full rounded-xl border border-brown/20 bg-ivory p-2 text-sm text-brown"
              >
                {SOURCES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Items Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-base font-serif">Order Items</Label>
              <button
                type="button"
                onClick={addItemRow}
                className="text-xs font-medium text-sage-dark hover:underline"
              >
                + Add Another Item
              </button>
            </div>

            <div className="space-y-2">
              {items.map((item, idx) => (
                <div key={idx} className="flex items-center gap-2 rounded-xl bg-cream p-2.5">
                  <Input
                    placeholder="Item title"
                    value={item.name}
                    onChange={(e) => updateItemRow(idx, { name: e.target.value })}
                    className="flex-1"
                  />
                  <Input
                    type="number"
                    placeholder="Price (₹)"
                    value={item.unitPrice}
                    onChange={(e) => updateItemRow(idx, { unitPrice: Number(e.target.value) })}
                    className="w-24"
                  />
                  <Input
                    type="number"
                    placeholder="Qty"
                    min={1}
                    value={item.quantity}
                    onChange={(e) => updateItemRow(idx, { quantity: Number(e.target.value) })}
                    className="w-16"
                  />
                  {items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeItemRow(idx)}
                      className="p-1 text-muted hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Payment & Status */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <Label>Payment Method</Label>
              <select
                value={form.payment_method}
                onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
                className="w-full rounded-xl border border-brown/20 bg-ivory p-2 text-sm text-brown"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label>Payment Status</Label>
              <select
                value={form.payment_status}
                onChange={(e) => setForm({ ...form, payment_status: e.target.value as PaymentStatus })}
                className="w-full rounded-xl border border-brown/20 bg-ivory p-2 text-sm text-brown"
              >
                {PAYMENT_STATUSES.map((ps) => (
                  <option key={ps} value={ps}>
                    {ps}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label>Order Status</Label>
              <select
                value={form.order_status}
                onChange={(e) => setForm({ ...form, order_status: e.target.value as OrderStatus })}
                className="w-full rounded-xl border border-brown/20 bg-ivory p-2 text-sm text-brown"
              >
                {Object.entries(STATUS_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Total display */}
          <div className="flex items-center justify-between rounded-xl bg-sage-50 p-4 border border-sage-200">
            <span className="font-medium text-brown">Calculated Total</span>
            <span className="font-serif text-2xl font-medium text-sage-dark">
              {formatINR(total)}
            </span>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-brown/10">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Save Order</Button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Add / Edit Expense Modal ────────────────────────────────────
function ExpenseFormModal({
  orderId,
  expense,
  onClose,
  onSaved,
}: {
  orderId: string | null;
  expense: Expense | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const categories = listExpenseCategories();
  const [category, setCategory] = useState<ExpenseCategory>(
    expense?.category || categories[0] || "Flowers"
  );
  const [description, setDescription] = useState(expense?.description || "");
  const [amount, setAmount] = useState(expense?.amount || 0);
  const [quantity, setQuantity] = useState(expense?.quantity || 1);
  const [spentOn, setSpentOn] = useState(
    expense?.spentOn || new Date().toISOString().slice(0, 10)
  );
  const [receiptPhoto, setReceiptPhoto] = useState<string | undefined>(
    expense?.receiptPhoto
  );
  const [error, setError] = useState<string | null>(null);

  // Compress photo in browser (max ~200 KB)
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const img = new Image();
    const reader = new FileReader();
    reader.onload = (ev) => {
      img.src = ev.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const maxDim = 800;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL("image/webp", 0.7);
        setReceiptPhoto(dataUrl);
      };
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) {
      setError("Please describe the expense");
      return;
    }
    if (amount <= 0) {
      setError("Amount must be greater than zero");
      return;
    }

    try {
      saveExpense({
        id: expense?.id || `exp-${Date.now()}`,
        orderId,
        category,
        description: description.trim(),
        amount: Number(amount),
        quantity: Number(quantity) || 1,
        spentOn,
        receiptPhoto,
        createdAt: expense?.createdAt || new Date().toISOString(),
      });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save expense");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-brown/70 p-4 backdrop-blur-sm">
      <div className="card-soft w-full max-w-md p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-brown/10 pb-3">
          <h3 className="font-serif text-xl text-brown">
            {expense ? "Edit Expense" : orderId ? "Add Order Expense" : "Add General Expense"}
          </h3>
          <button onClick={onClose} className="text-muted hover:text-brown">
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Category</Label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className="w-full rounded-xl border border-brown/20 bg-ivory p-2 text-sm text-brown"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <Label>Description *</Label>
            <Input
              required
              placeholder="e.g. Floating glass frame 8x10"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Unit Amount (₹) *</Label>
              <Input
                type="number"
                required
                min={1}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
              />
            </div>
            <div>
              <Label>Quantity</Label>
              <Input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
              />
            </div>
          </div>

          <div>
            <Label>Date Spent</Label>
            <Input
              type="date"
              value={spentOn}
              onChange={(e) => setSpentOn(e.target.value)}
            />
          </div>

          {/* Receipt Photo */}
          <div>
            <Label>Receipt Photo (optional, compressed &lt; 200 KB)</Label>
            <label className="mt-1 flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-brown/20 p-3 hover:bg-cream transition">
              <Upload className="h-4 w-4 text-sage-dark" />
              <span className="text-xs text-brown">
                {receiptPhoto ? "Change Receipt Photo" : "Upload receipt / bill"}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </label>
            {receiptPhoto && (
              <div className="mt-2 flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={receiptPhoto}
                  alt="Receipt"
                  className="h-12 w-12 rounded object-cover border border-brown/15"
                />
                <button
                  type="button"
                  onClick={() => setReceiptPhoto(undefined)}
                  className="text-xs text-destructive hover:underline"
                >
                  Remove receipt
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between rounded-xl bg-cream p-3 text-sm">
            <span className="text-muted">Line Total:</span>
            <span className="font-serif text-lg font-medium text-brown">
              {formatINR(amount * quantity)}
            </span>
          </div>

          <div className="flex justify-end gap-3 pt-3">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Save Expense</Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export { ExpenseFormModal };
