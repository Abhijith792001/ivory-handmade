"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  Plus,
  MoreHorizontal,
  ChevronDown,
  ChevronRight,
  MessageCircle,
  Copy,
  Edit2,
  Trash2,
  AlertCircle,
  Calendar,
  Clock,
  Package,
  Layers,
  ArrowUpDown,
  Check,
  X,
  CreditCard,
  DollarSign,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { formatINR, formatDate, cn } from "@/lib/utils";
import { waLink } from "@/lib/whatsapp";
import type { Order, CartItem, OrderStatus, PaymentStatus } from "@/types";
import type { Expense } from "@/types/references";

const STATUS_CONFIG: Record<
  OrderStatus,
  { label: string; bg: string; text: string; border: string }
> = {
  new: { label: "Order received", bg: "bg-amber-100", text: "text-amber-900", border: "border-amber-300" },
  making: { label: "Making", bg: "bg-sage-soft", text: "text-sage", border: "border-sage/30" },
  out_for_delivery: { label: "Out for delivery", bg: "bg-blue-50", text: "text-blue-900", border: "border-blue-200" },
  delivered: { label: "Delivered", bg: "bg-emerald-50", text: "text-emerald-900", border: "border-emerald-300" },
  cancelled: { label: "Cancelled", bg: "bg-rose-50", text: "text-terracotta", border: "border-terracotta/30" },
};

const PAYMENT_CONFIG: Record<
  string,
  { label: string; bg: string; text: string; border: string }
> = {
  paid: { label: "Paid", bg: "bg-emerald-50", text: "text-emerald-900", border: "border-emerald-300" },
  pending: { label: "Pending", bg: "bg-amber-50", text: "text-amber-900", border: "border-amber-300" },
  partly_paid: { label: "Partly paid", bg: "bg-blue-50", text: "text-blue-900", border: "border-blue-200" },
  failed: { label: "Failed", bg: "bg-rose-50", text: "text-terracotta", border: "border-terracotta/30" },
  whatsapp: { label: "WhatsApp", bg: "bg-emerald-50", text: "text-emerald-800", border: "border-emerald-200" },
};

const SOURCES = ["Website", "Instagram", "WhatsApp", "Walk-in", "Other"];

function getLocalDateStr(date: Date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getItemThumbnail(order: Order): { thumbnail?: string; summary: string } {
  const items = order.items || [];
  if (items.length === 0) return { summary: "No items" };

  const first = items[0];
  let thumbnail: string | undefined;

  if (first.kind === "product" || first.kind === "reference") {
    thumbnail = first.image;
  } else if (first.kind === "frame") {
    thumbnail = first.previewUrl || first.originalUrl;
  } else if (first.kind === "gift") {
    thumbnail = first.previewUrl;
  }

  const moreCount = items.length - 1;
  const summary = moreCount > 0 ? `${first.name} +${moreCount} more` : first.name;
  return { thumbnail, summary };
}

interface OrdersListViewProps {
  orders: Order[];
  expenses: Expense[];
  search: string;
  onSearchChange: (v: string) => void;
  statusFilter: string;
  onStatusFilterChange: (v: string) => void;
  paymentFilter: string;
  onPaymentFilterChange: (v: string) => void;
  sourceFilter: string;
  onSourceFilterChange: (v: string) => void;
  monthFilter: string;
  onMonthFilterChange: (v: string) => void;
  sortBy: string;
  onSortByChange: (v: string) => void;
  queryString: string;
  onUpdateStatus: (order: Order, newStatus: OrderStatus) => void;
  onUpdatePaymentStatus: (order: Order, newPaymentStatus: PaymentStatus) => void;
  onEditOrder: (order: Order) => void;
  onDuplicateOrder: (order: Order) => void;
  onDeleteOrder: (order: Order) => void;
}

export function OrdersListView({
  orders,
  expenses,
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  paymentFilter,
  onPaymentFilterChange,
  sourceFilter,
  onSourceFilterChange,
  monthFilter,
  onMonthFilterChange,
  sortBy,
  onSortByChange,
  queryString,
  onUpdateStatus,
  onUpdatePaymentStatus,
  onEditOrder,
  onDuplicateOrder,
  onDeleteOrder,
}: OrdersListViewProps) {
  const router = useRouter();

  // Collapsed states for groups
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({
    delivered: true,
    cancelled: true,
  });

  const toggleGroup = (groupKey: string) => {
    setCollapsedGroups((prev) => ({
      ...prev,
      [groupKey]: !prev[groupKey],
    }));
  };

  // Status dropdown popover state: orderId
  const [openStatusMenuId, setOpenStatusMenuId] = useState<string | null>(null);
  // Payment status dropdown popover state: orderId
  const [openPaymentMenuId, setOpenPaymentMenuId] = useState<string | null>(null);
  // Row action menu popover state: orderId
  const [openActionsMenuId, setOpenActionsMenuId] = useState<string | null>(null);

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = () => {
      setOpenStatusMenuId(null);
      setOpenPaymentMenuId(null);
      setOpenActionsMenuId(null);
    };
    window.addEventListener("click", handleClickOutside);
    return () => window.removeEventListener("click", handleClickOutside);
  }, []);

  // Map expenses by orderId and order_code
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

  const todayStr = useMemo(() => getLocalDateStr(new Date()), []);
  const tomorrowStr = useMemo(() => {
    const t = new Date();
    t.setDate(t.getDate() + 1);
    return getLocalDateStr(t);
  }, []);
  const endOfWeekStr = useMemo(() => {
    const d = new Date();
    const day = d.getDay();
    const diff = day === 0 ? 0 : 7 - day;
    d.setDate(d.getDate() + diff);
    return getLocalDateStr(d);
  }, []);

  // Group orders by delivery date sections
  const groupedSections = useMemo(() => {
    if (sortBy !== "delivery_date") {
      // Grouping is disabled when sorting by newest or total
      return null;
    }

    const groups: {
      key: string;
      title: string;
      orders: Order[];
      accent?: "red" | "sage" | "default";
      collapsible?: boolean;
    }[] = [
      { key: "overdue", title: "Overdue", orders: [], accent: "red" },
      { key: "today", title: "Today", orders: [], accent: "sage" },
      { key: "tomorrow", title: "Tomorrow", orders: [] },
      { key: "this_week", title: "This week", orders: [] },
      { key: "later", title: "Later", orders: [] },
      { key: "delivered", title: "Delivered", orders: [], collapsible: true },
      { key: "cancelled", title: "Cancelled", orders: [], collapsible: true },
    ];

    const map = new Map<string, Order[]>();
    groups.forEach((g) => map.set(g.key, g.orders));

    for (const order of orders) {
      if (order.order_status === "delivered") {
        map.get("delivered")?.push(order);
      } else if (order.order_status === "cancelled") {
        map.get("cancelled")?.push(order);
      } else if (!order.delivery_date) {
        map.get("later")?.push(order);
      } else if (order.delivery_date < todayStr) {
        map.get("overdue")?.push(order);
      } else if (order.delivery_date === todayStr) {
        map.get("today")?.push(order);
      } else if (order.delivery_date === tomorrowStr) {
        map.get("tomorrow")?.push(order);
      } else if (order.delivery_date <= endOfWeekStr) {
        map.get("this_week")?.push(order);
      } else {
        map.get("later")?.push(order);
      }
    }

    // Sort within active groups by delivery date soonest first
    groups.forEach((g) => {
      g.orders.sort((a, b) => {
        const da = a.delivery_date || "9999-12-31";
        const db = b.delivery_date || "9999-12-31";
        return da.localeCompare(db);
      });
    });

    return groups.filter((g) => g.orders.length > 0 || g.key === "today");
  }, [orders, sortBy, todayStr, tomorrowStr, endOfWeekStr]);

  // Navigate to order detail page
  const navigateToOrder = (code: string) => {
    const url = `/admin/orders/${code}${queryString ? `?${queryString}` : ""}`;
    router.push(url);
  };

  return (
    <div className="space-y-6">
      {/* List or Flat View */}
      {orders.length === 0 ? (
        <div className="card-soft py-16 text-center rounded-3xl bg-surface border border-border">
          <p className="font-serif text-2xl text-text">No orders match your filters</p>
          <p className="mt-1 text-sm text-text-muted">
            Try adjusting your search query, status or date filters.
          </p>
        </div>
      ) : groupedSections ? (
        /* Grouped View */
        <div className="space-y-6">
          {groupedSections.map((group) => {
            const isCollapsed = Boolean(collapsedGroups[group.key]);
            const isRed = group.accent === "red";
            const isSage = group.accent === "sage";

            return (
              <div
                key={group.key}
                className={cn(
                  "rounded-3xl border transition",
                  isRed
                    ? "border-terracotta/30 bg-rose-50/15"
                    : isSage
                    ? "border-sage/30 bg-sage-soft/10"
                    : "border-border bg-surface"
                )}
              >
                {/* Section Header */}
                <button
                  type="button"
                  onClick={() => toggleGroup(group.key)}
                  className="flex w-full items-center justify-between p-4 sm:px-6 sm:py-3.5 text-left"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        "font-serif text-lg sm:text-xl font-medium",
                        isRed ? "text-terracotta" : isSage ? "text-sage" : "text-text"
                      )}
                    >
                      {group.title}
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-xs font-semibold border",
                        isRed
                          ? "bg-rose-50 text-terracotta border-terracotta/30"
                          : isSage
                          ? "bg-sage-soft text-sage border-sage/30"
                          : "bg-ivory text-text border-border"
                      )}
                    >
                      {group.orders.length}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-text-muted">
                    <span>{isCollapsed ? "Expand" : "Collapse"}</span>
                    {isCollapsed ? (
                      <ChevronRight className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </div>
                </button>

                {/* Section Orders List */}
                {!isCollapsed && (
                  <div className="divide-y divide-border/60 border-t border-border/70">
                    {group.orders.map((order) => (
                      <OrderRow
                        key={order.id}
                        order={order}
                        expenses={
                          expensesByOrder.get(order.id) ||
                          expensesByOrder.get(order.order_code) ||
                          []
                        }
                        queryString={queryString}
                        onRowClick={() => navigateToOrder(order.order_code)}
                        onUpdateStatus={onUpdateStatus}
                        onUpdatePaymentStatus={onUpdatePaymentStatus}
                        onEditOrder={onEditOrder}
                        onDuplicateOrder={onDuplicateOrder}
                        onDeleteOrder={onDeleteOrder}
                        openStatusMenuId={openStatusMenuId}
                        setOpenStatusMenuId={setOpenStatusMenuId}
                        openPaymentMenuId={openPaymentMenuId}
                        setOpenPaymentMenuId={setOpenPaymentMenuId}
                        openActionsMenuId={openActionsMenuId}
                        setOpenActionsMenuId={setOpenActionsMenuId}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* Flat List (when sorted by newest or total) */
        <div className="rounded-3xl border border-border bg-surface overflow-hidden divide-y divide-border/60">
          {orders.map((order) => (
            <OrderRow
              key={order.id}
              order={order}
              expenses={
                expensesByOrder.get(order.id) ||
                expensesByOrder.get(order.order_code) ||
                []
              }
              queryString={queryString}
              onRowClick={() => navigateToOrder(order.order_code)}
              onUpdateStatus={onUpdateStatus}
              onUpdatePaymentStatus={onUpdatePaymentStatus}
              onEditOrder={onEditOrder}
              onDuplicateOrder={onDuplicateOrder}
              onDeleteOrder={onDeleteOrder}
              openStatusMenuId={openStatusMenuId}
              setOpenStatusMenuId={setOpenStatusMenuId}
              openPaymentMenuId={openPaymentMenuId}
              setOpenPaymentMenuId={setOpenPaymentMenuId}
              openActionsMenuId={openActionsMenuId}
              setOpenActionsMenuId={setOpenActionsMenuId}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ── Single Order Row Component ─────────────────────────────────
interface OrderRowProps {
  order: Order;
  expenses: Expense[];
  queryString: string;
  onRowClick: () => void;
  onUpdateStatus: (order: Order, newStatus: OrderStatus) => void;
  onUpdatePaymentStatus: (order: Order, newPaymentStatus: PaymentStatus) => void;
  onEditOrder: (order: Order) => void;
  onDuplicateOrder: (order: Order) => void;
  onDeleteOrder: (order: Order) => void;
  openStatusMenuId: string | null;
  setOpenStatusMenuId: (id: string | null) => void;
  openPaymentMenuId: string | null;
  setOpenPaymentMenuId: (id: string | null) => void;
  openActionsMenuId: string | null;
  setOpenActionsMenuId: (id: string | null) => void;
}

function OrderRow({
  order,
  expenses,
  queryString,
  onRowClick,
  onUpdateStatus,
  onUpdatePaymentStatus,
  onEditOrder,
  onDuplicateOrder,
  onDeleteOrder,
  openStatusMenuId,
  setOpenStatusMenuId,
  openPaymentMenuId,
  setOpenPaymentMenuId,
  openActionsMenuId,
  setOpenActionsMenuId,
}: OrderRowProps) {
  const router = useRouter();
  const { thumbnail, summary } = getItemThumbnail(order);

  // Profit calculation
  const hasExpenses = expenses.length > 0;
  const totalCost = expenses.reduce((s, e) => s + (e.amount || 0) * (e.quantity || 1), 0);
  const profit = order.total - totalCost;
  const margin = order.total > 0 ? (profit / order.total) * 100 : 0;

  const statusCfg = STATUS_CONFIG[order.order_status] || STATUS_CONFIG.new;
  const paymentCfg =
    PAYMENT_CONFIG[order.payment_status] || PAYMENT_CONFIG.pending;

  const isStatusMenuOpen = openStatusMenuId === order.id;
  const isPaymentMenuOpen = openPaymentMenuId === order.id;
  const isActionsMenuOpen = openActionsMenuId === order.id;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onRowClick();
    }
  };

  const expensesDetailUrl = `/admin/orders/${order.order_code}${queryString ? `?${queryString}` : ""}#expenses`;

  return (
    <div
      tabIndex={0}
      role="button"
      onKeyDown={handleKeyDown}
      onClick={onRowClick}
      className="group relative flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-4 transition hover:bg-ivory/60 focus:bg-ivory/60 focus:outline-none focus:ring-2 focus:ring-sage/40 cursor-pointer"
    >
      {/* Left section: code + customer + thumbnail summary */}
      <div className="flex items-start sm:items-center gap-3.5 min-w-0 sm:w-[42%] lg:w-[38%]">
        {/* Item Thumbnail */}
        <div className="relative shrink-0">
          {thumbnail ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={thumbnail}
              alt=""
              className="h-12 w-12 rounded-xl object-cover border border-border"
            />
          ) : (
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-ivory border border-border text-sage">
              <Package className="h-6 w-6" />
            </div>
          )}
        </div>

        {/* Code, Name, Phone & Item summary */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-sans font-semibold text-text text-sm sm:text-base lining-nums tabular-nums">
              #{order.order_code}
            </span>
            <span className="rounded-full bg-ivory px-2 py-0.5 text-[11px] font-medium text-text-muted border border-border">
              {order.source || "Website"}
            </span>
          </div>

          <p className="font-sans text-sm font-medium text-text truncate mt-0.5">
            {order.customer_name} ·{" "}
            <span className="text-text-muted text-xs lining-nums tabular-nums">
              {order.customer_phone}
            </span>
          </p>

          <p className="text-xs text-text-muted truncate mt-0.5">
            {summary}
          </p>
        </div>
      </div>

      {/* Middle section: Delivery slot + Statuses */}
      <div className="flex flex-wrap items-center gap-3 sm:gap-4 sm:w-[32%] lg:w-[34%]">
        {/* Delivery Date & Time Slot */}
        <div className="text-xs">
          <div className="flex items-center gap-1.5 font-medium text-text">
            <Calendar className="h-3.5 w-3.5 text-text-muted shrink-0" />
            <span className="lining-nums tabular-nums">
              {formatDate(order.delivery_date)}
            </span>
          </div>
          <p className="text-text-muted text-[11px] mt-0.5 pl-5">
            {order.time_slot || "Anytime"}
          </p>
        </div>

        {/* Order Status Badge with quick change popover */}
        <div className="relative">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setOpenPaymentMenuId(null);
              setOpenActionsMenuId(null);
              setOpenStatusMenuId(isStatusMenuOpen ? null : order.id);
            }}
            className={cn(
              "rounded-full px-2.5 py-1 text-xs font-semibold border transition hover:opacity-85 inline-flex items-center gap-1",
              statusCfg.bg,
              statusCfg.text,
              statusCfg.border
            )}
            title="Click to change order status"
          >
            <span>{statusCfg.label}</span>
            <ChevronDown className="h-3 w-3 opacity-60" />
          </button>

          {isStatusMenuOpen && (
            <div
              className="absolute left-0 top-full mt-1.5 z-40 w-44 rounded-2xl bg-surface border border-border p-1.5 shadow-lift text-xs"
              onClick={(e) => e.stopPropagation()}
            >
              <p className="px-2.5 py-1 text-[10px] uppercase font-semibold text-text-muted border-b border-border">
                Update status
              </p>
              {(Object.keys(STATUS_CONFIG) as OrderStatus[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    onUpdateStatus(order, s);
                    setOpenStatusMenuId(null);
                  }}
                  className={cn(
                    "w-full text-left px-2.5 py-1.5 rounded-xl transition flex items-center justify-between",
                    order.order_status === s
                      ? "bg-sage-soft text-sage font-semibold"
                      : "text-text hover:bg-ivory"
                  )}
                >
                  <span>{STATUS_CONFIG[s].label}</span>
                  {order.order_status === s && <Check className="h-3.5 w-3.5" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Payment Status Badge with quick toggle popover */}
        <div className="relative">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setOpenStatusMenuId(null);
              setOpenActionsMenuId(null);
              setOpenPaymentMenuId(isPaymentMenuOpen ? null : order.id);
            }}
            className={cn(
              "rounded-full px-2.5 py-1 text-xs font-semibold border transition hover:opacity-85 inline-flex items-center gap-1",
              paymentCfg.bg,
              paymentCfg.text,
              paymentCfg.border
            )}
            title="Click to update payment"
          >
            <span>{paymentCfg.label}</span>
            <ChevronDown className="h-3 w-3 opacity-60" />
          </button>

          {isPaymentMenuOpen && (
            <div
              className="absolute left-0 top-full mt-1.5 z-40 w-40 rounded-2xl bg-surface border border-border p-1.5 shadow-lift text-xs"
              onClick={(e) => e.stopPropagation()}
            >
              <p className="px-2.5 py-1 text-[10px] uppercase font-semibold text-text-muted border-b border-border">
                Payment status
              </p>
              {(["paid", "pending", "partly_paid"] as PaymentStatus[]).map((ps) => (
                <button
                  key={ps}
                  type="button"
                  onClick={() => {
                    onUpdatePaymentStatus(order, ps);
                    setOpenPaymentMenuId(null);
                  }}
                  className={cn(
                    "w-full text-left px-2.5 py-1.5 rounded-xl transition flex items-center justify-between",
                    order.payment_status === ps
                      ? "bg-sage-soft text-sage font-semibold"
                      : "text-text hover:bg-ivory"
                  )}
                >
                  <span>{PAYMENT_CONFIG[ps].label}</span>
                  {order.payment_status === ps && <Check className="h-3.5 w-3.5" />}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right section: Total + Profit + Actions */}
      <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4 sm:w-[26%] lg:w-[28%] shrink-0">
        {/* Total & Profit */}
        <div className="text-right">
          <p className="font-sans font-semibold text-base text-text lining-nums tabular-nums">
            {formatINR(order.total)}
          </p>

          <div className="mt-0.5">
            {!hasExpenses ? (
              <Link
                href={expensesDetailUrl}
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-900 border border-amber-300 hover:bg-amber-100 transition"
                title="Add expenses to calculate profit"
              >
                No expenses yet
              </Link>
            ) : (
              <p
                className={cn(
                  "text-xs font-semibold lining-nums tabular-nums",
                  profit >= 0 ? "text-sage" : "text-terracotta"
                )}
              >
                Profit {formatINR(profit)}{" "}
                <span className="font-normal text-text-muted">
                  ({margin.toFixed(0)}%)
                </span>
              </p>
            )}
          </div>
        </div>

        {/* WhatsApp Button */}
        <a
          href={waLink(
            order.customer_phone,
            `Hello ${order.customer_name}, regards from Ivory! Regarding your order #${order.order_code}...`
          )}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="grid h-8 w-8 place-items-center rounded-full bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition"
          aria-label={`WhatsApp ${order.customer_name}`}
          title="Chat on WhatsApp"
        >
          <MessageCircle className="h-4 w-4" />
        </a>

        {/* "⋯" More Actions Menu */}
        <div className="relative">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setOpenStatusMenuId(null);
              setOpenPaymentMenuId(null);
              setOpenActionsMenuId(isActionsMenuOpen ? null : order.id);
            }}
            className="grid h-8 w-8 place-items-center rounded-full bg-ivory text-text hover:bg-ivory-deep border border-border transition"
            aria-label="Order actions"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>

          {isActionsMenuOpen && (
            <div
              className="absolute right-0 top-full mt-1.5 z-40 w-44 rounded-2xl bg-surface border border-border p-1.5 shadow-lift text-xs"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => {
                  setOpenActionsMenuId(null);
                  onEditOrder(order);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-xl text-text hover:bg-ivory transition flex items-center gap-2"
              >
                <Edit2 className="h-3.5 w-3.5 text-text-muted" />
                <span>Edit order</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setOpenActionsMenuId(null);
                  onDuplicateOrder(order);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-xl text-text hover:bg-ivory transition flex items-center gap-2"
              >
                <Copy className="h-3.5 w-3.5 text-text-muted" />
                <span>Duplicate order</span>
              </button>

              <div className="my-1 border-t border-border" />

              <button
                type="button"
                onClick={() => {
                  setOpenActionsMenuId(null);
                  onDeleteOrder(order);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-xl text-terracotta hover:bg-rose-50 transition flex items-center gap-2"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete order</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
