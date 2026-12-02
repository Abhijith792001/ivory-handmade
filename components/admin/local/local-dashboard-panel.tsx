"use client";
import { useMemo, useState } from "react";
import { Download, AlertTriangle, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { formatINR } from "@/lib/utils";
import { useLocalStore } from "@/store/local-store";

const formatMonthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
const csvCell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;

export function LocalDashboardPanel() {
  const orders = useLocalStore((s) => s.orders);
  const expenses = useLocalStore((s) => s.expenses);
  const categories = useLocalStore((s) => s.expenseCategories);

  // Available months (sorted descending)
  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    orders.forEach((o) => o.created_at && set.add(o.created_at.slice(0, 7)));
    expenses.forEach((e) => e.spentOn && set.add(e.spentOn.slice(0, 7)));
    const arr = Array.from(set).sort().reverse();
    if (arr.length === 0) arr.push(formatMonthKey(new Date()));
    return arr;
  }, [orders, expenses]);

  const [selectedMonth, setSelectedMonth] = useState(availableMonths[0]);
  const activeMonth = availableMonths.includes(selectedMonth) ? selectedMonth : availableMonths[0];

  // Current month orders and expenses
  const monthOrders = useMemo(() => {
    return orders.filter((o) => o.created_at?.startsWith(activeMonth));
  }, [orders, activeMonth]);

  const activeMonthOrders = useMemo(() => {
    return monthOrders.filter((o) => o.order_status !== "cancelled");
  }, [monthOrders]);

  const monthExpenses = useMemo(() => {
    return expenses.filter((e) => e.spentOn?.startsWith(activeMonth));
  }, [expenses, activeMonth]);

  // Summary Metrics
  const orderCount = activeMonthOrders.length;
  const revenue = activeMonthOrders.reduce((sum, o) => sum + o.total, 0);

  const orderExpensesTotal = monthExpenses
    .filter((e) => e.orderId != null)
    .reduce((sum, e) => sum + e.amount * e.quantity, 0);

  const generalExpensesTotal = monthExpenses
    .filter((e) => e.orderId == null)
    .reduce((sum, e) => sum + e.amount * e.quantity, 0);

  const totalCosts = orderExpensesTotal + generalExpensesTotal;
  const netProfit = revenue - totalCosts;
  const avgProfitPerOrder = orderCount > 0 ? Math.round(netProfit / orderCount) : 0;

  // Delivered orders with NO expenses recorded
  const deliveredWithoutExpenses = useMemo(() => {
    const orderExpenseMap = new Set(expenses.map((e) => e.orderId).filter(Boolean));
    return activeMonthOrders.filter((o) => o.order_status === "delivered" && !orderExpenseMap.has(o.id));
  }, [activeMonthOrders, expenses]);

  // Last 6 months trend data for Plain SVG bar chart
  const sixMonthsTrend = useMemo(() => {
    const list: { month: string; label: string; rev: number; exp: number; profit: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mStr = formatMonthKey(d);
      const mLabel = d.toLocaleString("default", { month: "short" });

      const mActiveOrders = orders.filter((o) => o.created_at?.startsWith(mStr) && o.order_status !== "cancelled");
      const rev = mActiveOrders.reduce((s, o) => s + o.total, 0);
      const exp = expenses
        .filter((e) => e.spentOn?.startsWith(mStr))
        .reduce((s, e) => s + e.amount * e.quantity, 0);
      const profit = rev - exp;
      list.push({ month: mStr, label: mLabel, rev, exp, profit });
    }
    return list;
  }, [orders, expenses]);

  // Max value for SVG scale
  const maxBarValue = Math.max(1, ...sixMonthsTrend.map((m) => Math.max(m.rev, m.exp, Math.abs(m.profit))));

  // Expenses by category for the month
  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const exp of monthExpenses) {
      const catName = categories.find((c) => c.id === exp.categoryId)?.name || "Other";
      map.set(catName, (map.get(catName) || 0) + exp.amount * exp.quantity);
    }
    return Array.from(map.entries())
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount);
  }, [monthExpenses, categories]);

  // Top 5 products / designs by profit for the month
  const topProducts = useMemo(() => {
    const map = new Map<string, { name: string; rev: number; exp: number; count: number }>();
    const orderExpenseMap = new Map<string, number>();
    for (const e of monthExpenses) {
      if (e.orderId) {
        orderExpenseMap.set(e.orderId, (orderExpenseMap.get(e.orderId) || 0) + e.amount * e.quantity);
      }
    }

    activeMonthOrders.forEach((o) => {
      const orderExp = orderExpenseMap.get(o.id) || 0;
      o.items.forEach((it) => {
        const key = it.name;
        const current = map.get(key) || { name: it.name, rev: 0, exp: 0, count: 0 };
        current.rev += it.unitPrice * it.quantity;
        current.count += it.quantity;
        // Proportion of order cost
        const propCost = o.subtotal > 0 ? (it.unitPrice * it.quantity / o.subtotal) * orderExp : 0;
        current.exp += propCost;
        map.set(key, current);
      });
    });

    return Array.from(map.values())
      .map((p) => ({ ...p, profit: p.rev - p.exp }))
      .sort((a, b) => b.profit - a.profit)
      .slice(0, 5);
  }, [activeMonthOrders, monthExpenses]);

  // Export CSV for current month
  const handleExportCsv = () => {
    const lines: string[] = [];
    lines.push(csvCell(`Ivory Studio - Performance Report (${activeMonth})`));
    lines.push("");

    // Orders summary
    lines.push("Order Code,Date,Customer,Source,Payment Method,Payment Status,Order Status,Subtotal,Delivery Fee,Total Revenue,Estimated Costs,Estimated Profit");
    const orderExpenseMap = new Map<string, number>();
    for (const e of monthExpenses) {
      if (e.orderId) {
        orderExpenseMap.set(e.orderId, (orderExpenseMap.get(e.orderId) || 0) + e.amount * e.quantity);
      }
    }

    monthOrders.forEach((o) => {
      const costs = orderExpenseMap.get(o.id) || 0;
      const prof = o.order_status === "cancelled" ? 0 : o.total - costs;
      lines.push(
        [
          csvCell(o.order_code),
          csvCell(o.delivery_date),
          csvCell(o.customer_name),
          csvCell(o.source || "Website"),
          csvCell(o.payment_method),
          csvCell(o.payment_status),
          csvCell(o.order_status),
          o.subtotal,
          o.delivery_fee,
          o.total,
          costs,
          prof,
        ].join(",")
      );
    });

    lines.push("");
    lines.push("All Expense Lines");
    lines.push("Date,Category,Description,Order Code,Unit Amount,Qty,Line Total");
    monthExpenses.forEach((e) => {
      const catName = categories.find((c) => c.id === e.categoryId)?.name || "General";
      const orderCode = e.orderId ? orders.find((o) => o.id === e.orderId)?.order_code || e.orderId : "General Studio";
      lines.push(
        [
          csvCell(e.spentOn),
          csvCell(catName),
          csvCell(e.description),
          csvCell(orderCode),
          e.amount,
          e.quantity,
          e.amount * e.quantity,
        ].join(",")
      );
    });

    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ivory-monthly-report-${activeMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      {/* Header with Month Picker & CSV export */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl text-brown">Studio Dashboard</h1>
          <p className="text-[13px] text-muted">Monthly financial overview, orders, expenses, and net profit.</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted" />
            <Select
              value={activeMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-cream border-brown/15 text-[13px]"
            >
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </Select>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            className="rounded-full border-brown/20 text-brown hover:bg-cream"
          >
            <Download className="h-3.5 w-3.5 mr-1.5" /> Export CSV
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <div className="rounded-2xl bg-ivory p-4 border border-brown/10 shadow-soft">
          <span className="text-[12px] uppercase tracking-wider text-muted font-medium">Orders</span>
          <p className="mt-2 font-serif text-3xl text-brown">{orderCount}</p>
          <span className="text-[11px] text-muted">Excludes cancelled</span>
        </div>

        <div className="rounded-2xl bg-ivory p-4 border border-brown/10 shadow-soft">
          <span className="text-[12px] uppercase tracking-wider text-muted font-medium">Revenue</span>
          <p className="mt-2 font-serif text-3xl text-brown">{formatINR(revenue)}</p>
          <span className="text-[11px] text-muted">Order totals</span>
        </div>

        <div className="rounded-2xl bg-ivory p-4 border border-brown/10 shadow-soft">
          <span className="text-[12px] uppercase tracking-wider text-muted font-medium">Order Costs</span>
          <p className="mt-2 font-serif text-3xl text-[#8A3B1E]">{formatINR(orderExpensesTotal)}</p>
          <span className="text-[11px] text-muted">Materials & florals</span>
        </div>

        <div className="rounded-2xl bg-ivory p-4 border border-brown/10 shadow-soft">
          <span className="text-[12px] uppercase tracking-wider text-muted font-medium">General Costs</span>
          <p className="mt-2 font-serif text-3xl text-[#8A3B1E]">{formatINR(generalExpensesTotal)}</p>
          <span className="text-[11px] text-muted">Ads, tools, ribbons</span>
        </div>

        <div className="rounded-2xl bg-ivory p-4 border border-brown/10 shadow-soft">
          <span className="text-[12px] uppercase tracking-wider text-muted font-medium">Net Profit</span>
          <p className={`mt-2 font-serif text-3xl font-medium ${netProfit >= 0 ? "text-sage-dark" : "text-destructive"}`}>
            {formatINR(netProfit)}
          </p>
          <span className="text-[11px] text-muted">{revenue > 0 ? Math.round((netProfit / revenue) * 100) : 0}% net margin</span>
        </div>

        <div className="rounded-2xl bg-ivory p-4 border border-brown/10 shadow-soft">
          <span className="text-[12px] uppercase tracking-wider text-muted font-medium">Avg Profit/Order</span>
          <p className={`mt-2 font-serif text-3xl font-medium ${avgProfitPerOrder >= 0 ? "text-sage-dark" : "text-destructive"}`}>
            {formatINR(avgProfitPerOrder)}
          </p>
          <span className="text-[11px] text-muted">Per active order</span>
        </div>
      </div>

      {/* Warnings: Delivered with no expenses */}
      {deliveredWithoutExpenses.length > 0 && (
        <div className="rounded-2xl bg-[#FFF6E5] border border-[#F2DEBA] p-4 text-[14px]">
          <div className="flex items-center gap-2 font-medium text-[#8A4F1D]">
            <AlertTriangle className="h-4 w-4" /> Warning: {deliveredWithoutExpenses.length} delivered orders have no expenses recorded!
          </div>
          <p className="mt-1 text-[13px] text-[#7A4518]">
            To ensure profit calculations are accurate, add material and delivery costs to these completed orders:
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {deliveredWithoutExpenses.map((o) => (
              <span key={o.id} className="rounded-md bg-ivory px-2 py-0.5 text-[12px] font-medium text-brown border border-[#F2DEBA]">
                #{o.order_code} · {o.customer_name} ({formatINR(o.total)})
              </span>
            ))}
          </div>
        </div>
      )}

      {/* 6-Month Trend Plain SVG Chart */}
      <div className="rounded-2xl bg-ivory p-6 border border-brown/10 shadow-soft space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-serif text-xl text-brown">Revenue vs Expenses vs Profit</h2>
            <p className="text-[13px] text-muted">6-month trend (plain SVG)</p>
          </div>
          <div className="flex items-center gap-4 text-[12px]">
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-sage-dark inline-block" /> Revenue
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-[#8A3B1E] inline-block" /> Expenses
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-[#D4AF6A] inline-block" /> Profit
            </div>
          </div>
        </div>

        {/* SVG Chart */}
        <div className="pt-4 overflow-x-auto">
          <svg className="w-full h-56 min-w-[500px]" viewBox="0 0 600 200" preserveAspectRatio="none">
            {/* Grid lines */}
            <line x1="40" y1="20" x2="580" y2="20" stroke="#E9E2D8" strokeDasharray="3,3" />
            <line x1="40" y1="80" x2="580" y2="80" stroke="#E9E2D8" strokeDasharray="3,3" />
            <line x1="40" y1="140" x2="580" y2="140" stroke="#E9E2D8" strokeDasharray="3,3" />
            <line x1="40" y1="170" x2="580" y2="170" stroke="#6B3A1E" strokeWidth="1" opacity="0.2" />

            {sixMonthsTrend.map((item, idx) => {
              const groupX = 60 + idx * 85;
              const barWidth = 18;

              const revH = Math.max(2, (item.rev / maxBarValue) * 140);
              const expH = Math.max(2, (item.exp / maxBarValue) * 140);
              const profH = Math.max(2, (Math.max(0, item.profit) / maxBarValue) * 140);

              return (
                <g key={item.month}>
                  {/* Revenue Bar */}
                  <rect
                    x={groupX}
                    y={170 - revH}
                    width={barWidth}
                    height={revH}
                    rx="3"
                    fill="#3F5A36"
                  />
                  {/* Expense Bar */}
                  <rect
                    x={groupX + 22}
                    y={170 - expH}
                    width={barWidth}
                    height={expH}
                    rx="3"
                    fill="#8A3B1E"
                  />
                  {/* Profit Bar */}
                  <rect
                    x={groupX + 44}
                    y={170 - profH}
                    width={barWidth}
                    height={profH}
                    rx="3"
                    fill="#D4AF6A"
                  />

                  {/* Month Label */}
                  <text
                    x={groupX + 32}
                    y={190}
                    textAnchor="middle"
                    fontSize="11"
                    fill="#6B3A1E"
                    fontFamily="sans-serif"
                  >
                    {item.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Two columns: Expenses by category & Top Products */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Category Breakdown */}
        <div className="rounded-2xl bg-ivory p-6 border border-brown/10 shadow-soft space-y-4">
          <h2 className="font-serif text-xl text-brown">Expenses by Category ({activeMonth})</h2>
          {categoryBreakdown.length === 0 ? (
            <p className="text-[13px] text-muted italic">No expenses recorded for this month.</p>
          ) : (
            <div className="space-y-3">
              {categoryBreakdown.map((cat) => {
                const pct = totalCosts > 0 ? Math.round((cat.amount / totalCosts) * 100) : 0;
                return (
                  <div key={cat.name} className="space-y-1">
                    <div className="flex justify-between text-[13px]">
                      <span className="font-medium text-brown">{cat.name}</span>
                      <span className="text-muted">{formatINR(cat.amount)} ({pct}%)</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-cream overflow-hidden">
                      <div className="h-full bg-sage-dark rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Top 5 Products by Profit */}
        <div className="rounded-2xl bg-ivory p-6 border border-brown/10 shadow-soft space-y-4">
          <h2 className="font-serif text-xl text-brown">Top Products & Designs by Profit</h2>
          {topProducts.length === 0 ? (
            <p className="text-[13px] text-muted italic">No orders recorded for this month.</p>
          ) : (
            <div className="divide-y divide-brown/10">
              {topProducts.map((p, idx) => (
                <div key={p.name} className="flex items-center justify-between py-2.5 text-[14px]">
                  <div>
                    <p className="font-medium text-brown">
                      #{idx + 1} {p.name}
                    </p>
                    <p className="text-[12px] text-muted">
                      {p.count} sold · Revenue {formatINR(p.rev)} · Cost {formatINR(p.exp)}
                    </p>
                  </div>
                  <span className="font-serif text-lg text-sage-dark font-medium">
                    +{formatINR(p.profit)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
