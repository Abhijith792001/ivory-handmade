"use client";

import { useMemo, useState } from "react";
import {
  TrendingUp,
  TrendingDown,
  ShoppingBag,
  DollarSign,
  Receipt,
  Download,
  AlertCircle,
  Award,
  Calendar,
  Layers,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { listOrders, listExpenses, listExpenseCategories } from "@/lib/local-db";
import { formatINR, formatDate } from "@/lib/utils";
import type { Order } from "@/types";
import type { Expense } from "@/types/references";

interface DashboardTabProps {
  onSelectOrder?: (orderId: string) => void;
}

export function DashboardTab({ onSelectOrder }: DashboardTabProps) {
  const orders = listOrders();
  const expenses = listExpenses();
  const categories = listExpenseCategories();

  // Determine available months from data
  const monthOptions = useMemo(() => {
    const set = new Set<string>();
    for (const o of orders) {
      if (o.created_at) set.add(o.created_at.slice(0, 7));
    }
    for (const e of expenses) {
      if (e.spentOn) set.add(e.spentOn.slice(0, 7));
      else if (e.createdAt) set.add(e.createdAt.slice(0, 7));
    }
    const current = new Date().toISOString().slice(0, 7);
    set.add(current);
    return Array.from(set).sort().reverse();
  }, [orders, expenses]);

  const [selectedMonth, setSelectedMonth] = useState<string>("all");

  // Filter orders and expenses based on selected month
  const { filteredOrders, filteredExpenses, prevMonthStats } = useMemo(() => {
    const isAll = selectedMonth === "all";

    const ords = isAll
      ? orders
      : orders.filter((o) => (o.created_at || "").startsWith(selectedMonth));

    const exps = isAll
      ? expenses
      : expenses.filter(
          (e) => (e.spentOn || e.createdAt || "").startsWith(selectedMonth)
        );

    return { filteredOrders: ords, filteredExpenses: exps, prevMonthStats: null };
  }, [orders, expenses, selectedMonth]);

  // Order expenses map by orderId
  const expensesByOrder = useMemo(() => {
    const map = new Map<string, number>();
    for (const exp of expenses) {
      if (exp.orderId) {
        const current = map.get(exp.orderId) || 0;
        map.set(exp.orderId, current + exp.amount * exp.quantity);
      }
    }
    return map;
  }, [expenses]);

  // Calculate high level metrics
  const activeOrders = filteredOrders.filter((o) => o.order_status !== "cancelled");
  const totalRevenue = activeOrders.reduce((sum, o) => sum + (o.total || 0), 0);

  const orderExpensesTotal = filteredExpenses
    .filter((e) => e.orderId !== null)
    .reduce((sum, e) => sum + e.amount * e.quantity, 0);

  const generalExpensesTotal = filteredExpenses
    .filter((e) => e.orderId === null)
    .reduce((sum, e) => sum + e.amount * e.quantity, 0);

  const totalExpenses = orderExpensesTotal + generalExpensesTotal;
  const netProfit = totalRevenue - totalExpenses;
  const profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;
  const avgProfitPerOrder =
    activeOrders.length > 0 ? (totalRevenue - orderExpensesTotal) / activeOrders.length : 0;

  // Delivered orders with NO expenses added
  const deliveredWithoutExpenses = useMemo(() => {
    return orders.filter((o) => {
      if (o.order_status !== "delivered") return false;
      const expCost = expensesByOrder.get(o.id) || expensesByOrder.get(o.order_code) || 0;
      return expCost === 0;
    });
  }, [orders, expensesByOrder]);

  // Top 5 orders by profit
  const topProfitOrders = useMemo(() => {
    return orders
      .filter((o) => o.order_status !== "cancelled")
      .map((o) => {
        const cost = expensesByOrder.get(o.id) || expensesByOrder.get(o.order_code) || 0;
        const profit = o.total - cost;
        const margin = o.total > 0 ? (profit / o.total) * 100 : 0;
        return { order: o, cost, profit, margin };
      })
      .sort((a, b) => b.profit - a.profit)
      .slice(0, 5);
  }, [orders, expensesByOrder]);

  // Expenses breakdown by category
  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of categories) map.set(c, 0);

    for (const e of filteredExpenses) {
      const current = map.get(e.category) || 0;
      map.set(e.category, current + e.amount * e.quantity);
    }

    return Array.from(map.entries())
      .map(([cat, total]) => ({
        category: cat,
        total,
        percentage: totalExpenses > 0 ? (total / totalExpenses) * 100 : 0,
      }))
      .filter((x) => x.total > 0)
      .sort((a, b) => b.total - a.total);
  }, [filteredExpenses, categories, totalExpenses]);

  // Last 6 months data for SVG Bar Chart
  const last6MonthsData = useMemo(() => {
    const months: { label: string; key: string; rev: number; exp: number; profit: number }[] = [];
    const now = new Date();

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = d.toISOString().slice(0, 7);
      const label = d.toLocaleString("default", { month: "short" });

      const mOrders = orders.filter(
        (o) => (o.created_at || "").startsWith(key) && o.order_status !== "cancelled"
      );
      const mRev = mOrders.reduce((s, o) => s + (o.total || 0), 0);

      const mExp = expenses
        .filter((e) => (e.spentOn || e.createdAt || "").startsWith(key))
        .reduce((s, e) => s + e.amount * e.quantity, 0);

      months.push({
        label,
        key,
        rev: mRev,
        exp: mExp,
        profit: mRev - mExp,
      });
    }

    return months;
  }, [orders, expenses]);

  // CSV Export
  const exportCsv = () => {
    const headers = [
      "Order ID",
      "Customer",
      "Phone",
      "Source",
      "Status",
      "Payment",
      "Revenue (INR)",
      "Expenses (INR)",
      "Net Profit (INR)",
      "Margin %",
      "Date",
    ];

    const rows = filteredOrders.map((o) => {
      const cost = expensesByOrder.get(o.id) || expensesByOrder.get(o.order_code) || 0;
      const isCancelled = o.order_status === "cancelled";
      const rev = isCancelled ? 0 : o.total;
      const profit = rev - cost;
      const margin = rev > 0 ? ((profit / rev) * 100).toFixed(1) : "0";

      return [
        o.order_code,
        `"${o.customer_name}"`,
        `"${o.customer_phone}"`,
        o.source || "Website",
        o.order_status,
        o.payment_method || "",
        rev,
        cost,
        profit,
        `${margin}%`,
        o.created_at?.slice(0, 10) || "",
      ].join(",");
    });

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `ivory-profit-report-${selectedMonth}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Find max value for SVG Chart scaling
  const maxBarValue = Math.max(
    ...last6MonthsData.map((m) => Math.max(m.rev, m.exp, 1000))
  );

  return (
    <div className="space-y-8">
      {/* Top Header & Month Filter */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl text-text">Studio Analytics & Profit</h1>
          <p className="mt-1 text-sm text-text-muted">
            Overview of revenue, operational expenses and net margins.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Month Picker */}
          <div className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-1.5 shadow-sm">
            <Calendar className="h-4 w-4 text-sage" />
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-transparent text-sm font-medium text-text focus:outline-none"
              aria-label="Filter by month"
            >
              <option value="all">All Time</option>
              {monthOptions.map((m) => {
                const date = new Date(`${m}-01T00:00:00`);
                const label = date.toLocaleString("default", {
                  month: "long",
                  year: "numeric",
                });
                return (
                  <option key={m} value={m}>
                    {label}
                  </option>
                );
              })}
            </select>
          </div>

          <Button variant="outline" size="sm" onClick={exportCsv} className="gap-2">
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        </div>
      </div>

      {/* KPI Metric Cards Grid */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <div className="card-soft p-4 sm:p-5">
          <div className="flex items-center justify-between text-text-muted">
            <span className="text-[12px] font-medium uppercase tracking-wider text-text-muted">Orders</span>
            <ShoppingBag className="h-4 w-4 text-sage" />
          </div>
          <p className="mt-3 font-sans font-semibold text-2xl text-text tabular-nums lining-nums sm:text-3xl">
            {activeOrders.length}
          </p>
          <span className="mt-1 block text-[12px] text-text-muted">
            {filteredOrders.length - activeOrders.length} cancelled
          </span>
        </div>

        <div className="card-soft p-4 sm:p-5">
          <div className="flex items-center justify-between text-text-muted">
            <span className="text-[12px] font-medium uppercase tracking-wider text-text-muted">Revenue</span>
            <DollarSign className="h-4 w-4 text-sage" />
          </div>
          <p className="mt-3 font-sans font-semibold text-2xl text-text tabular-nums lining-nums sm:text-3xl">
            {formatINR(totalRevenue)}
          </p>
          <span className="mt-1 block text-[12px] text-text-muted">Excl. cancelled</span>
        </div>

        <div className="card-soft p-4 sm:p-5">
          <div className="flex items-center justify-between text-text-muted">
            <span className="text-[12px] font-medium uppercase tracking-wider text-text-muted">Order Costs</span>
            <Receipt className="h-4 w-4 text-text-muted" />
          </div>
          <p className="mt-3 font-sans font-semibold text-2xl text-text tabular-nums lining-nums sm:text-3xl">
            {formatINR(orderExpensesTotal)}
          </p>
          <span className="mt-1 block text-[12px] text-text-muted">Materials & crafts</span>
        </div>

        <div className="card-soft p-4 sm:p-5">
          <div className="flex items-center justify-between text-text-muted">
            <span className="text-[12px] font-medium uppercase tracking-wider text-text-muted">General Costs</span>
            <Layers className="h-4 w-4 text-text-muted" />
          </div>
          <p className="mt-3 font-sans font-semibold text-2xl text-text tabular-nums lining-nums sm:text-3xl">
            {formatINR(generalExpensesTotal)}
          </p>
          <span className="mt-1 block text-[12px] text-text-muted">Ads, studio supplies</span>
        </div>

        <div className="card-soft p-4 sm:p-5">
          <div className="flex items-center justify-between text-text-muted">
            <span className="text-[12px] font-medium uppercase tracking-wider text-text-muted">Net Profit</span>
            {netProfit >= 0 ? (
              <TrendingUp className="h-4 w-4 text-sage" />
            ) : (
              <TrendingDown className="h-4 w-4 text-terracotta" />
            )}
          </div>
          <p
            className={`mt-3 font-sans font-semibold text-2xl tabular-nums lining-nums sm:text-3xl ${
              netProfit >= 0 ? "text-sage" : "text-terracotta"
            }`}
          >
            {formatINR(netProfit)}
          </p>
          <span className="mt-1 block text-[12px] text-text-muted">
            {profitMargin.toFixed(1)}% margin
          </span>
        </div>

        <div className="card-soft p-4 sm:p-5">
          <div className="flex items-center justify-between text-text-muted">
            <span className="text-[12px] font-medium uppercase tracking-wider text-text-muted">Avg Profit</span>
            <Award className="h-4 w-4 text-sage" />
          </div>
          <p className="mt-3 font-sans font-semibold text-2xl text-text tabular-nums lining-nums sm:text-3xl">
            {formatINR(Math.round(avgProfitPerOrder))}
          </p>
          <span className="mt-1 block text-[12px] text-text-muted">Per active order</span>
        </div>
      </div>

      {/* Charts & Breakdown Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* SVG Bar Chart: Last 6 Months */}
        <div className="card-soft p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl text-text">Last 6 Months (Revenue vs Expenses)</h2>
            <div className="flex items-center gap-4 text-[12px] text-text-muted">
              <span className="flex items-center gap-1.5 font-medium">
                <span className="h-2.5 w-2.5 rounded-full bg-sage" /> Revenue
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                <span className="h-2.5 w-2.5 rounded-full bg-terracotta" /> Costs
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                <span className="h-2.5 w-2.5 rounded-full bg-[#8C9A6E]" /> Profit
              </span>
            </div>
          </div>

          <div className="mt-6">
            <svg
              viewBox="0 0 600 240"
              className="h-60 w-full overflow-visible"
              aria-label="Monthly comparison bar chart"
            >
              {/* Grid Lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((pct, i) => {
                const y = 200 - pct * 170;
                const val = Math.round((pct * maxBarValue) / 100) * 100;
                return (
                  <g key={i}>
                    <line
                      x1="40"
                      y1={y}
                      x2="590"
                      y2={y}
                      stroke="#E8DCCB"
                      strokeDasharray="4 4"
                    />
                    <text
                      x="35"
                      y={y + 4}
                      textAnchor="end"
                      fill="#6B5444"
                      fontSize="11"
                      className="font-sans tabular-nums"
                    >
                      ₹{val}
                    </text>
                  </g>
                );
              })}

              {/* Bars per Month */}
              {last6MonthsData.map((m, idx) => {
                const xBase = 65 + idx * 88;
                const revH = (m.rev / maxBarValue) * 170;
                const expH = (m.exp / maxBarValue) * 170;
                const profitH = (Math.max(0, m.profit) / maxBarValue) * 170;

                return (
                  <g key={m.key}>
                    {/* Revenue Bar (Sage) */}
                    <rect
                      x={xBase}
                      y={200 - revH}
                      width="18"
                      height={Math.max(revH, 2)}
                      rx="3"
                      fill="#4F5E3A"
                    />

                    {/* Expense Bar (Terracotta) */}
                    <rect
                      x={xBase + 20}
                      y={200 - expH}
                      width="18"
                      height={Math.max(expH, 2)}
                      rx="3"
                      fill="#B5562F"
                    />

                    {/* Profit Bar (Sage tint) */}
                    <rect
                      x={xBase + 40}
                      y={200 - profitH}
                      width="18"
                      height={Math.max(profitH, 2)}
                      rx="3"
                      fill="#8C9A6E"
                    />

                    {/* Month Label */}
                    <text
                      x={xBase + 30}
                      y="222"
                      textAnchor="middle"
                      fill="#3B2416"
                      fontSize="12"
                      fontWeight="500"
                      className="font-sans"
                    >
                      {m.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Expenses by Category Breakdown */}
        <div className="card-soft p-6">
          <h2 className="font-serif text-xl text-text">Expenses by Category</h2>
          <p className="mt-1 text-xs text-text-muted">Distribution for selected time window</p>

          <div className="mt-6 space-y-4">
            {categoryBreakdown.length === 0 ? (
              <p className="py-8 text-center text-sm text-text-muted">No expenses recorded yet.</p>
            ) : (
              categoryBreakdown.map((item) => (
                <div key={item.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-text">{item.category}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-text-muted tabular-nums">{item.percentage.toFixed(1)}%</span>
                      <span className="font-medium text-text tabular-nums">{formatINR(item.total)}</span>
                    </div>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-ivory-deep">
                    <div
                      className="h-full rounded-full bg-sage transition-all duration-500"
                      style={{ width: `${item.percentage}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Bottom Section: Top 5 by Profit & Delivered Orders Missing Expenses */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Top 5 by Profit */}
        <div className="card-soft p-6">
          <h2 className="font-serif text-xl text-text">Top 5 Orders by Profit</h2>
          <p className="mt-1 text-xs text-text-muted">Most profitable customer orders</p>

          <div className="mt-4 divide-y divide-border">
            {topProfitOrders.length === 0 ? (
              <p className="py-8 text-center text-sm text-text-muted">No orders available.</p>
            ) : (
              topProfitOrders.map(({ order, cost, profit, margin }) => (
                <div
                  key={order.id}
                  className="flex items-center justify-between py-3.5"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-text tabular-nums">#{order.order_code}</span>
                      <span className="text-xs text-text-muted">· {order.customer_name}</span>
                    </div>
                    <p className="text-xs text-text-muted tabular-nums">
                      Revenue {formatINR(order.total)} · Costs {formatINR(cost)}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="font-sans text-lg font-semibold text-sage tabular-nums">
                      +{formatINR(profit)}
                    </p>
                    <span className="text-xs font-semibold text-sage tabular-nums">
                      {margin.toFixed(1)}% margin
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Delivered Orders Without Expenses Added Alert */}
        <div className="card-soft p-6">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-terracotta" />
            <h2 className="font-serif text-xl text-text">Needs Expense Tracking</h2>
          </div>
          <p className="mt-1 text-xs text-text-muted">
            Delivered orders with ₹0 recorded expenses. Log costs to ensure accurate margins.
          </p>

          <div className="mt-4 divide-y divide-border">
            {deliveredWithoutExpenses.length === 0 ? (
              <div className="py-8 text-center text-sm text-sage font-medium">
                ✓ All delivered orders have their material expenses recorded!
              </div>
            ) : (
              deliveredWithoutExpenses.map((order) => (
                <div
                  key={order.id}
                  className="flex items-center justify-between py-3.5"
                >
                  <div>
                    <p className="font-semibold text-text tabular-nums">#{order.order_code}</p>
                    <p className="text-xs text-text-muted">
                      {order.customer_name} · Delivered {order.delivery_date}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-text tabular-nums">
                      {formatINR(order.total)}
                    </span>
                    {onSelectOrder && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onSelectOrder(order.id)}
                      >
                        Add costs
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
