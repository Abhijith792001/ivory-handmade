"use client";

import { Suspense, useState, useEffect, useMemo, useCallback } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Phone,
  MessageCircle,
  MapPin,
  Calendar,
  Clock,
  Printer,
  Copy,
  Edit2,
  Trash2,
  Sparkles,
  Download,
  Upload,
  Plus,
  CheckCircle2,
  AlertCircle,
  Package,
  Layers,
  Save,
  Check,
  X,
  CreditCard,
  DollarSign,
  ArrowRight,
  MoreVertical,
  ExternalLink,
} from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { OrderModal } from "@/components/admin/order-modal";
import { ExpenseFormModal, CopyExpenseModal } from "@/components/admin/expense-modal";
import { Button } from "@/components/ui/button";
import { Textarea, Label } from "@/components/ui/input";
import {
  getOrder,
  listOrders,
  saveOrder,
  deleteOrder,
  duplicateOrder,
  listExpenses,
  deleteExpense,
  saveReference,
} from "@/lib/local-db";
import { formatINR, formatDate, cn } from "@/lib/utils";
import { waLink } from "@/lib/whatsapp";
import type { Order, CartItem, OrderStatus, PaymentStatus } from "@/types";
import type { Expense, DesignReference } from "@/types/references";

const STATUS_CONFIG: Record<
  OrderStatus,
  { label: string; bg: string; text: string; border: string; step: number }
> = {
  new: { label: "Order received", bg: "bg-amber-100", text: "text-amber-900", border: "border-amber-300", step: 1 },
  making: { label: "Making", bg: "bg-sage-soft", text: "text-sage", border: "border-sage/30", step: 2 },
  out_for_delivery: { label: "Out for delivery", bg: "bg-blue-50", text: "text-blue-900", border: "border-blue-200", step: 3 },
  delivered: { label: "Delivered", bg: "bg-emerald-50", text: "text-emerald-900", border: "border-emerald-300", step: 4 },
  cancelled: { label: "Cancelled", bg: "bg-rose-50", text: "text-terracotta", border: "border-terracotta/30", step: 0 },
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

function OrderDetailContent() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const codeParam = typeof params?.code === "string" ? params.code : "";

  const [order, setOrder] = useState<Order | null | undefined>(undefined);
  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const [orderExpenses, setOrderExpenses] = useState<Expense[]>([]);

  // Internal notes editing state
  const [notes, setNotes] = useState("");
  const [notesSaved, setNotesSaved] = useState(false);

  // Modals
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [copyModalOpen, setCopyModalOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [actionsMenuOpen, setActionsMenuOpen] = useState(false);
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);

  // Print slip settings
  const [printHidePrices, setPrintHidePrices] = useState(false);

  // Toast / feedback message
  const [feedback, setFeedback] = useState<string | null>(null);
  const showFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3500);
  };

  const loadData = useCallback(() => {
    const found = getOrder(codeParam);
    setOrder(found || null);
    if (found) {
      setNotes(found.internal_notes || "");
      // Load expenses linked to this order
      const allExps = listExpenses();
      const exps = allExps.filter(
        (e) => e.orderId === found.id || e.orderId === found.order_code
      );
      setOrderExpenses(exps);
    }
    setAllOrders(listOrders());
  }, [codeParam]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Back to orders URL preserving filters query
  const backQuery = searchParams.toString();
  const backToOrdersUrl = `/admin/orders${backQuery ? `?${backQuery}` : ""}`;

  // Previous and Next orders in current list order
  const { prevOrder, nextOrder } = useMemo(() => {
    if (!order || allOrders.length === 0) return { prevOrder: null, nextOrder: null };
    const idx = allOrders.findIndex(
      (o) => o.id === order.id || o.order_code === order.order_code
    );
    if (idx < 0) return { prevOrder: null, nextOrder: null };
    return {
      prevOrder: idx > 0 ? allOrders[idx - 1] : null,
      nextOrder: idx < allOrders.length - 1 ? allOrders[idx + 1] : null,
    };
  }, [order, allOrders]);

  // Financial calculations
  const totalCost = orderExpenses.reduce(
    (sum, e) => sum + (e.amount || 0) * (e.quantity || 1),
    0
  );
  const hasExpenses = orderExpenses.length > 0;
  const profit = order ? order.total - totalCost : 0;
  const margin = order && order.total > 0 ? (profit / order.total) * 100 : 0;

  // Save internal notes
  const handleSaveNotes = () => {
    if (!order) return;
    const updated: Order = { ...order, internal_notes: notes.trim() };
    saveOrder(updated);
    setOrder(updated);
    setNotesSaved(true);
    setTimeout(() => setNotesSaved(false), 2500);
    showFeedback("Internal notes saved");
  };

  // Status update
  const handleStatusChange = (newStatus: OrderStatus) => {
    if (!order) return;
    const updated: Order = { ...order, order_status: newStatus };
    saveOrder(updated);
    loadData();
    setStatusMenuOpen(false);
    showFeedback(`Status changed to ${STATUS_CONFIG[newStatus]?.label || newStatus}`);
  };

  // Payment status update
  const handlePaymentStatusChange = (newStatus: PaymentStatus) => {
    if (!order) return;
    const amountPaid =
      newStatus === "paid" ? order.total : newStatus === "pending" ? 0 : order.amount_paid;
    const updated: Order = {
      ...order,
      payment_status: newStatus,
      amount_paid: amountPaid,
    };
    saveOrder(updated);
    loadData();
    showFeedback(`Payment updated to ${newStatus}`);
  };

  // Add to references
  const handleAddToReferences = () => {
    if (!order) return;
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
      isActive: false, // Inactive draft
      isFeatured: false,
      isPastOrder: true,
      sortOrder: 50,
      customisableFields: [
        { id: "f-names", name: "Names / Inscription", type: "text", required: false },
      ],
      createdAt: new Date().toISOString(),
    };

    saveReference(newRef);
    setActionsMenuOpen(false);
    showFeedback(`Created draft reference: "${title}". View it in References tab.`);
  };

  // Duplicate order
  const handleDuplicate = () => {
    if (!order) return;
    const dup = duplicateOrder(order);
    showFeedback(`Duplicated as new order #${dup.order_code}`);
    router.push(`/admin/orders/${dup.order_code}${backQuery ? `?${backQuery}` : ""}`);
  };

  // Delete order
  const handleDelete = () => {
    if (!order) return;
    deleteOrder(order.id);
    router.push(backToOrdersUrl);
  };

  // Trigger print
  const handlePrintSlip = (hidePrices: boolean) => {
    setPrintHidePrices(hidePrices);
    setActionsMenuOpen(false);
    setTimeout(() => {
      window.print();
    }, 150);
  };

  // Loading state
  if (order === undefined) {
    return (
      <div className="grid min-h-[400px] place-items-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-sage border-t-transparent" />
      </div>
    );
  }

  // Not found friendly state
  if (order === null) {
    return (
      <div className="card-soft max-w-lg mx-auto my-12 p-8 text-center rounded-3xl bg-surface border border-border">
        <div className="grid h-14 w-14 place-items-center rounded-full bg-ivory text-terracotta mx-auto border border-border">
          <AlertCircle className="h-7 w-7" />
        </div>
        <h2 className="mt-4 font-serif text-2xl text-text">Order Not Found</h2>
        <p className="mt-2 text-sm text-text-muted">
          Order <strong>#{codeParam}</strong> does not exist or may have been deleted.
        </p>
        <div className="mt-6">
          <Button asChild>
            <Link href={backToOrdersUrl}>
              <ArrowLeft className="mr-2 h-4 w-4" /> Back to orders
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const statusCfg = STATUS_CONFIG[order.order_status] || STATUS_CONFIG.new;
  const paymentCfg = PAYMENT_CONFIG[order.payment_status] || PAYMENT_CONFIG.pending;

  return (
    <>
      {/* ── PRINT-ONLY SLIP LAYOUT ─────────────────────────────── */}
      <div className="hidden print:block font-sans p-8 max-w-2xl mx-auto text-black bg-white">
        <div className="border-b-2 border-black pb-4 flex justify-between items-start">
          <div>
            <h1 className="font-serif text-3xl font-bold tracking-tight">IVORY</h1>
            <p className="text-xs uppercase tracking-widest text-gray-600 mt-0.5">Handmade in Kerala</p>
          </div>
          <div className="text-right">
            <h2 className="text-xl font-bold font-mono">#{order.order_code}</h2>
            <p className="text-xs text-gray-500 mt-0.5">Date: {formatDate(order.created_at)}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6 my-6 border-b border-gray-300 pb-6 text-sm">
          <div>
            <p className="text-xs uppercase tracking-wider text-gray-500 font-semibold mb-1">Deliver To:</p>
            <p className="font-bold text-base">{order.customer_name}</p>
            <p>{order.address_line}</p>
            <p>{order.city} - {order.pincode}</p>
            {order.landmark && <p className="text-xs text-gray-600">Landmark: {order.landmark}</p>}
            <p className="mt-1 font-mono">{order.customer_phone}</p>
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-wider text-gray-500 font-semibold mb-1">Delivery Schedule:</p>
            <p className="font-bold">{formatDate(order.delivery_date)}</p>
            <p className="text-xs">{order.time_slot}</p>
            <p className="mt-2 text-xs uppercase tracking-wider text-gray-500 font-semibold">Status:</p>
            <p className="font-medium capitalize">{order.order_status.replace(/_/g, " ")}</p>
          </div>
        </div>

        {order.gift_message && (
          <div className="mb-6 p-4 rounded-lg bg-gray-50 border border-gray-200">
            <p className="text-xs uppercase tracking-wider text-gray-500 font-semibold mb-1">Gift Note Card:</p>
            <p className="italic font-serif text-base text-gray-800">“{order.gift_message}”</p>
          </div>
        )}

        <div className="mb-6">
          <p className="text-xs uppercase tracking-wider text-gray-500 font-semibold mb-2">Ordered Items:</p>
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-black text-xs uppercase">
                <th className="py-2">Item</th>
                <th className="py-2 text-center w-16">Qty</th>
                {!printHidePrices && <th className="py-2 text-right w-24">Price</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {order.items.map((item, idx) => (
                <tr key={idx} className="py-2">
                  <td className="py-3">
                    <p className="font-semibold text-sm">{item.name}</p>
                    {item.kind === "frame" && (
                      <p className="text-xs text-gray-600">
                        {item.sizeLabel} · {item.styleName} {item.mat ? "· white mat" : ""} {item.engraving ? `· "${item.engraving}"` : ""}
                      </p>
                    )}
                    {item.kind === "gift" && (
                      <p className="text-xs text-gray-600">
                        Box: {item.boxName} · Ribbon: {item.ribbonColor} · Items: {item.items.map(i => i.name).join(", ")}
                      </p>
                    )}
                    {item.kind === "product" && item.note && (
                      <p className="text-xs text-gray-600">Note: {item.note}</p>
                    )}
                  </td>
                  <td className="py-3 text-center">{item.quantity}</td>
                  {!printHidePrices && (
                    <td className="py-3 text-right font-mono">{formatINR(item.unitPrice * item.quantity)}</td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!printHidePrices && (
          <div className="border-t-2 border-black pt-4 flex justify-between items-center text-base font-bold">
            <span>Total Amount:</span>
            <span className="font-mono">{formatINR(order.total)}</span>
          </div>
        )}

        <div className="mt-12 pt-6 border-t border-gray-200 text-center text-xs text-gray-500">
          <p>Handmade with love in Kerala · Ivory Studio</p>
          <p className="mt-0.5">hello@ivoryhandmade.in · ivoryhandmade.in</p>
        </div>
      </div>

      {/* ── SCREEN LAYOUT ────────────────────────────────────────── */}
      <div className="print:hidden space-y-6 pb-20 lg:pb-8">
        {/* Header navigation bar */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-4">
          <div className="flex items-center gap-3 flex-wrap">
            <Link
              href={backToOrdersUrl}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-text hover:bg-ivory transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to orders
            </Link>

            <span className="text-text-muted">/</span>

            <h1 className="font-sans font-bold text-2xl sm:text-3xl text-text lining-nums tabular-nums">
              #{order.order_code}
            </h1>

            {/* Status & Payment Badges */}
            <span
              className={cn(
                "rounded-full px-3 py-1 text-xs font-semibold border",
                statusCfg.bg,
                statusCfg.text,
                statusCfg.border
              )}
            >
              {statusCfg.label}
            </span>

            <span
              className={cn(
                "rounded-full px-2.5 py-1 text-xs font-semibold border",
                paymentCfg.bg,
                paymentCfg.text,
                paymentCfg.border
              )}
            >
              {paymentCfg.label}
            </span>

            <span className="rounded-full bg-ivory px-2.5 py-1 text-xs font-medium text-text-muted border border-border">
              {order.source || "Website"}
            </span>
          </div>

          {/* Right Header: Prev/Next & Actions Menu */}
          <div className="flex items-center gap-2">
            {/* Prev / Next buttons */}
            <div className="flex items-center rounded-2xl bg-ivory p-1 border border-border">
              <Button
                variant="ghost"
                size="sm"
                disabled={!prevOrder}
                asChild={Boolean(prevOrder)}
                className="h-8 px-2 text-xs text-text disabled:opacity-30"
                title={prevOrder ? `Previous: #${prevOrder.order_code}` : "No previous order"}
              >
                {prevOrder ? (
                  <Link href={`/admin/orders/${prevOrder.order_code}${backQuery ? `?${backQuery}` : ""}`}>
                    <ChevronLeft className="h-4 w-4" /> Prev
                  </Link>
                ) : (
                  <span>
                    <ChevronLeft className="h-4 w-4" /> Prev
                  </span>
                )}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={!nextOrder}
                asChild={Boolean(nextOrder)}
                className="h-8 px-2 text-xs text-text disabled:opacity-30"
                title={nextOrder ? `Next: #${nextOrder.order_code}` : "No next order"}
              >
                {nextOrder ? (
                  <Link href={`/admin/orders/${nextOrder.order_code}${backQuery ? `?${backQuery}` : ""}`}>
                    Next <ChevronRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <span>
                    Next <ChevronRight className="h-4 w-4" />
                  </span>
                )}
              </Button>
            </div>

            {/* Actions Menu Dropdown */}
            <div className="relative">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActionsMenuOpen(!actionsMenuOpen)}
                className="gap-1.5 text-xs rounded-2xl"
              >
                <span>Actions</span>
                <MoreVertical className="h-3.5 w-3.5" />
              </Button>

              {actionsMenuOpen && (
                <div
                  className="absolute right-0 top-full mt-1.5 z-40 w-52 rounded-2xl bg-surface border border-border p-1.5 shadow-lift text-xs"
                  onClick={() => setActionsMenuOpen(false)}
                >
                  <button
                    onClick={() => setEditModalOpen(true)}
                    className="w-full text-left px-3 py-2 rounded-xl text-text hover:bg-ivory flex items-center gap-2"
                  >
                    <Edit2 className="h-3.5 w-3.5 text-text-muted" /> Edit order
                  </button>

                  <button
                    onClick={handleDuplicate}
                    className="w-full text-left px-3 py-2 rounded-xl text-text hover:bg-ivory flex items-center gap-2"
                  >
                    <Copy className="h-3.5 w-3.5 text-text-muted" /> Duplicate order
                  </button>

                  <button
                    onClick={() => handlePrintSlip(false)}
                    className="w-full text-left px-3 py-2 rounded-xl text-text hover:bg-ivory flex items-center gap-2"
                  >
                    <Printer className="h-3.5 w-3.5 text-text-muted" /> Print order slip
                  </button>

                  <button
                    onClick={() => handlePrintSlip(true)}
                    className="w-full text-left px-3 py-2 rounded-xl text-text hover:bg-ivory flex items-center gap-2"
                  >
                    <Printer className="h-3.5 w-3.5 text-text-muted" /> Print slip (no prices)
                  </button>

                  <button
                    onClick={handleAddToReferences}
                    className="w-full text-left px-3 py-2 rounded-xl text-text hover:bg-ivory flex items-center gap-2"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-text-muted" /> Add to references
                  </button>

                  <div className="my-1 border-t border-border" />

                  <button
                    onClick={() => setDeleteConfirmOpen(true)}
                    className="w-full text-left px-3 py-2 rounded-xl text-terracotta hover:bg-rose-50 flex items-center gap-2"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete order
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Feedback message banner */}
        {feedback && (
          <div className="rounded-2xl bg-sage-soft border border-sage/30 p-3.5 text-sm text-sage font-medium animate-in fade-in flex items-center justify-between">
            <span>{feedback}</span>
            <button onClick={() => setFeedback(null)} className="text-sage hover:opacity-70">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Created date note */}
        <p className="text-xs text-text-muted">
          Order placed on {formatDate(order.created_at)} · Source: {order.source || "Website"}
        </p>

        {/* Two-column Layout on Desktop */}
        <div className="grid gap-8 lg:grid-cols-[1fr_360px] xl:grid-cols-[1fr_380px] items-start">
          {/* ── LEFT COLUMN: Main content ──────────────────────── */}
          <div className="space-y-8">
            {/* 1. Items section */}
            <div className="card-soft rounded-3xl p-6 bg-surface border border-border space-y-5">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h2 className="font-serif text-2xl text-text">Ordered Items</h2>
                <span className="text-xs font-semibold text-text-muted">
                  {order.items.length} {order.items.length === 1 ? "item" : "items"}
                </span>
              </div>

              <div className="space-y-4">
                {order.items.map((item, idx) => (
                  <ItemRow
                    key={item.key || idx}
                    item={item}
                    index={idx + 1}
                    orderCode={order.order_code}
                  />
                ))}
              </div>
            </div>

            {/* 2. Gift Message */}
            {order.gift_message && (
              <div className="card-soft rounded-3xl p-6 bg-surface border border-border space-y-2">
                <p className="eyebrow text-sage">Customer Gift Message</p>
                <div className="rounded-2xl bg-ivory p-4 border border-border/80">
                  <p className="font-serif italic text-lg sm:text-xl text-text leading-relaxed">
                    “{order.gift_message}”
                  </p>
                </div>
              </div>
            )}

            {/* 3. Customer Uploads (if any) */}
            {order.customer_uploads && order.customer_uploads.length > 0 && (
              <div className="card-soft rounded-3xl p-6 bg-surface border border-border space-y-4">
                <h3 className="font-serif text-xl text-text">Customer Uploaded Files</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {order.customer_uploads.map((file, i) => (
                    <a
                      key={i}
                      href={file.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group relative rounded-2xl overflow-hidden border border-border bg-ivory aspect-square flex flex-col items-center justify-center p-2 hover:border-sage transition"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={file.url} alt="" className="object-cover w-full h-full rounded-xl" />
                      <span className="absolute bottom-2 text-[10px] bg-surface/90 border border-border px-2 py-0.5 rounded-full font-medium">
                        {file.name || `Photo ${i + 1}`}
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* 4. Internal Notes (editable, saved) */}
            <div className="card-soft rounded-3xl p-6 bg-surface border border-border space-y-3">
              <div className="flex items-center justify-between">
                <Label className="font-serif text-xl text-text">Internal Studio Notes</Label>
                {notesSaved && (
                  <span className="text-xs text-sage font-medium inline-flex items-center gap-1">
                    <Check className="h-3.5 w-3.5" /> Saved
                  </span>
                )}
              </div>
              <p className="text-xs text-text-muted">
                Private notes for studio makers and couriers. Not visible to the customer.
              </p>
              <Textarea
                rows={3}
                placeholder="e.g. Needs extra golden shred; call customer before dispatching..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full"
              />
              <div className="flex justify-end">
                <Button size="sm" onClick={handleSaveNotes} className="gap-1.5 text-xs">
                  <Save className="h-3.5 w-3.5" /> Save notes
                </Button>
              </div>
            </div>

            {/* 5. Expenses section (Anchor id #expenses) */}
            <div id="expenses" className="card-soft rounded-3xl p-6 bg-surface border border-border space-y-5 scroll-mt-20">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border pb-3">
                <div>
                  <h2 className="font-serif text-2xl text-text">Job Expenses</h2>
                  <p className="text-xs text-text-muted mt-0.5">
                    Track material costs, frames, florals, printing and courier for this order.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setCopyModalOpen(true)}
                    className="text-xs h-8"
                  >
                    Copy from previous
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => {
                      setEditingExpense(null);
                      setExpenseModalOpen(true);
                    }}
                    className="gap-1 text-xs h-8"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add expense
                  </Button>
                </div>
              </div>

              {orderExpenses.length === 0 ? (
                <div className="rounded-2xl border-2 border-dashed border-amber-300/70 bg-amber-50/30 p-6 text-center space-y-2">
                  <p className="font-serif text-lg text-text">No expenses recorded yet</p>
                  <p className="text-xs text-text-muted max-w-sm mx-auto">
                    Add the materials and packaging costs for this order so your profit margin is accurately tracked.
                  </p>
                  <Button
                    size="sm"
                    onClick={() => {
                      setEditingExpense(null);
                      setExpenseModalOpen(true);
                    }}
                    className="mt-2 text-xs"
                  >
                    <Plus className="mr-1 h-3.5 w-3.5" /> Record First Expense
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="divide-y divide-border/60 rounded-2xl border border-border bg-ivory/50 overflow-hidden">
                    {orderExpenses.map((exp) => (
                      <div
                        key={exp.id}
                        className="flex items-center justify-between p-3.5 text-xs sm:text-sm hover:bg-surface transition"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {exp.receiptPhoto ? (
                            <a
                              href={exp.receiptPhoto}
                              target="_blank"
                              rel="noreferrer"
                              className="shrink-0 group relative"
                              title="Click to view full receipt"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={exp.receiptPhoto}
                                alt="Receipt"
                                className="h-10 w-10 rounded-xl object-cover border border-border"
                              />
                            </a>
                          ) : (
                            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface border border-border text-sage text-[11px] font-semibold">
                              {exp.category.slice(0, 2).toUpperCase()}
                            </div>
                          )}

                          <div className="min-w-0">
                            <p className="font-medium text-text truncate">
                              <span className="text-text-muted">[{exp.category}]</span> {exp.description}
                            </p>
                            <p className="text-[11px] text-text-muted mt-0.5 lining-nums tabular-nums">
                              {formatINR(exp.amount)} × {exp.quantity} · Spent on {exp.spentOn}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0 ml-3">
                          <span className="font-sans font-semibold text-text lining-nums tabular-nums">
                            {formatINR(exp.amount * exp.quantity)}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingExpense(exp);
                              setExpenseModalOpen(true);
                            }}
                            className="p-1 text-text-muted hover:text-text rounded"
                            title="Edit expense"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              deleteExpense(exp.id);
                              loadData();
                              showFeedback("Expense removed");
                            }}
                            className="p-1 text-text-muted hover:text-destructive rounded"
                            title="Delete expense"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Expenses Subtotal */}
                  <div className="flex items-center justify-between rounded-2xl bg-ivory p-3.5 border border-border text-xs sm:text-sm">
                    <span className="font-medium text-text-muted">Total Recorded Expenses:</span>
                    <span className="font-sans font-semibold text-text lining-nums tabular-nums">
                      {formatINR(totalCost)}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* 6. Status History Timeline */}
            <div className="card-soft rounded-3xl p-6 bg-surface border border-border space-y-4">
              <h3 className="font-serif text-xl text-text">Status History Timeline</h3>

              {(!order.status_history || order.status_history.length === 0) ? (
                <p className="text-xs text-text-muted">No timeline recorded.</p>
              ) : (
                <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-border">
                  {order.status_history.map((entry, idx) => {
                    const cfg = STATUS_CONFIG[entry.status] || STATUS_CONFIG.new;
                    return (
                      <div key={idx} className="relative">
                        {/* Dot */}
                        <div className="absolute -left-6 top-1 grid h-5 w-5 place-items-center rounded-full bg-surface border-2 border-sage text-[10px] text-sage">
                          <Check className="h-2.5 w-2.5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className={cn(
                                "rounded-full px-2 py-0.5 text-[11px] font-semibold border",
                                cfg.bg,
                                cfg.text,
                                cfg.border
                              )}
                            >
                              {cfg.label}
                            </span>
                            <span className="text-[11px] text-text-muted">
                              {new Date(entry.timestamp).toLocaleString("en-IN", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                                hour: "numeric",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>
                          {entry.note && (
                            <p className="text-xs text-text-muted mt-1 leading-relaxed">
                              {entry.note}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* ── RIGHT COLUMN: Sticky Sidebar ─────────────────────── */}
          <div className="space-y-6 lg:sticky lg:top-6">
            {/* Customer & Delivery Card */}
            <div className="card-soft rounded-3xl p-6 bg-surface border border-border space-y-4">
              <h3 className="font-serif text-xl text-text border-b border-border pb-3">
                Customer & Delivery
              </h3>

              <div>
                <p className="text-xs uppercase tracking-wider text-text-muted font-semibold">
                  Customer
                </p>
                <p className="font-sans font-semibold text-base text-text mt-0.5">
                  {order.customer_name}
                </p>
                {order.customer_email && (
                  <p className="text-xs text-text-muted">{order.customer_email}</p>
                )}
              </div>

              {/* Contact actions */}
              <div className="flex items-center gap-2 pt-1">
                <a
                  href={`tel:${order.customer_phone}`}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-2xl bg-ivory border border-border px-3 py-2 text-xs font-semibold text-text hover:bg-ivory-deep transition"
                >
                  <Phone className="h-3.5 w-3.5 text-sage" />
                  <span>Call {order.customer_phone}</span>
                </a>

                <a
                  href={waLink(
                    order.customer_phone,
                    `Hello ${order.customer_name}, regards from Ivory! Regarding your order #${order.order_code}...`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition"
                  title="Chat on WhatsApp"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>WhatsApp</span>
                </a>
              </div>

              {/* Delivery Address */}
              <div className="border-t border-border pt-3">
                <p className="text-xs uppercase tracking-wider text-text-muted font-semibold">
                  Delivery Address
                </p>
                <div className="flex items-start gap-2 mt-1.5 text-xs text-text">
                  <MapPin className="h-4 w-4 text-sage shrink-0 mt-0.5" />
                  <div className="leading-relaxed">
                    <p>{order.address_line}</p>
                    <p>
                      {order.city} - {order.pincode}
                    </p>
                    {order.landmark && (
                      <p className="text-text-muted mt-0.5">
                        Landmark: {order.landmark}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Delivery Schedule */}
              <div className="border-t border-border pt-3">
                <p className="text-xs uppercase tracking-wider text-text-muted font-semibold">
                  Delivery Schedule
                </p>
                <div className="mt-1.5 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5 font-medium text-text">
                    <Calendar className="h-3.5 w-3.5 text-sage shrink-0" />
                    <span>{formatDate(order.delivery_date)}</span>
                  </div>
                  <span className="text-text-muted">{order.time_slot}</span>
                </div>
              </div>
            </div>

            {/* Change Status Card */}
            <div className="card-soft rounded-3xl p-6 bg-surface border border-border space-y-3">
              <h3 className="font-serif text-xl text-text border-b border-border pb-3">
                Order Status
              </h3>

              <div className="grid grid-cols-2 gap-2">
                {(["new", "making", "out_for_delivery", "delivered"] as OrderStatus[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => handleStatusChange(st)}
                    className={cn(
                      "rounded-2xl px-3 py-2 text-xs font-semibold border transition text-center",
                      order.order_status === st
                        ? "bg-sage text-on-sage shadow-card border-sage"
                        : "bg-ivory text-text border-border hover:bg-ivory-deep"
                    )}
                  >
                    {STATUS_CONFIG[st].label}
                  </button>
                ))}
              </div>

              {order.order_status !== "cancelled" ? (
                <button
                  type="button"
                  onClick={() => handleStatusChange("cancelled")}
                  className="w-full text-center text-xs text-terracotta hover:underline pt-1"
                >
                  Mark as Cancelled
                </button>
              ) : (
                <p className="text-center text-xs text-terracotta font-medium">
                  This order is cancelled.
                </p>
              )}
            </div>

            {/* Payment Details Card */}
            <div className="card-soft rounded-3xl p-6 bg-surface border border-border space-y-3">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h3 className="font-serif text-xl text-text">Payment</h3>
                <span
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-xs font-semibold border",
                    paymentCfg.bg,
                    paymentCfg.text,
                    paymentCfg.border
                  )}
                >
                  {paymentCfg.label}
                </span>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-text-muted">Payment Method:</span>
                  <span className="font-medium text-text">{order.payment_method || "UPI"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-muted">Total Order Amount:</span>
                  <span className="font-semibold text-text lining-nums tabular-nums">
                    {formatINR(order.total)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-muted">Amount Paid:</span>
                  <span className="font-medium text-text lining-nums tabular-nums">
                    {formatINR(order.amount_paid ?? (order.payment_status === "paid" ? order.total : 0))}
                  </span>
                </div>
              </div>

              {order.payment_status !== "paid" ? (
                <Button
                  size="sm"
                  className="w-full mt-2"
                  onClick={() => handlePaymentStatusChange("paid")}
                >
                  <Check className="mr-1.5 h-4 w-4" /> Mark as Paid
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full mt-2 text-xs"
                  onClick={() => handlePaymentStatusChange("pending")}
                >
                  Revert to Pending
                </Button>
              )}
            </div>

            {/* Money Card (Total − Expenses = Profit) */}
            <div className="card-soft rounded-3xl p-6 bg-surface border border-border space-y-4">
              <h3 className="font-serif text-xl text-text border-b border-border pb-3">
                Money & Profitability
              </h3>

              {!hasExpenses ? (
                <div className="rounded-2xl bg-amber-50 border border-amber-300 p-4 text-center space-y-2">
                  <p className="font-sans font-semibold text-sm text-amber-900">
                    No expenses yet
                  </p>
                  <p className="text-xs text-amber-800 leading-relaxed">
                    Profit margin cannot be calculated until you add material & job expenses.
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setEditingExpense(null);
                      setExpenseModalOpen(true);
                    }}
                    className="text-xs bg-surface border-amber-300 text-amber-900 hover:bg-amber-100"
                  >
                    + Add Expenses
                  </Button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-text-muted">Order Total Revenue:</span>
                    <span className="font-semibold text-text lining-nums tabular-nums">
                      {formatINR(order.total)}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-text-muted">Total Material & Courier:</span>
                    <span className="font-medium text-text lining-nums tabular-nums">
                      - {formatINR(totalCost)}
                    </span>
                  </div>

                  <div className="border-t border-border pt-2 flex items-center justify-between">
                    <div>
                      <p className="text-xs uppercase font-semibold text-text-muted">
                        Net Profit
                      </p>
                      <p className="text-[11px] text-text-muted">
                        Margin: {margin.toFixed(1)}%
                      </p>
                    </div>

                    <span
                      className={cn(
                        "font-sans text-2xl font-semibold lining-nums tabular-nums",
                        profit >= 0 ? "text-sage" : "text-terracotta"
                      )}
                    >
                      {formatINR(profit)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── MOBILE STICKY BOTTOM BAR ─────────────────────────── */}
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-surface/95 border-t border-border p-3 backdrop-blur-md lg:hidden flex items-center gap-3 shadow-lift">
          <a
            href={waLink(
              order.customer_phone,
              `Hello ${order.customer_name}, regards from Ivory! Regarding your order #${order.order_code}...`
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-card hover:bg-emerald-700 transition"
          >
            <MessageCircle className="h-4 w-4" /> WhatsApp
          </a>

          <div className="relative">
            <Button
              variant="outline"
              onClick={() => setStatusMenuOpen(!statusMenuOpen)}
              className="rounded-2xl px-4 py-2.5 text-xs font-semibold"
            >
              Change status
            </Button>

            {statusMenuOpen && (
              <div
                className="absolute right-0 bottom-full mb-2 z-50 w-48 rounded-2xl bg-surface border border-border p-1.5 shadow-lift text-xs"
                onClick={() => setStatusMenuOpen(false)}
              >
                {(Object.keys(STATUS_CONFIG) as OrderStatus[]).map((s) => (
                  <button
                    key={s}
                    onClick={() => handleStatusChange(s)}
                    className="w-full text-left px-3 py-2 rounded-xl text-text hover:bg-ivory transition"
                  >
                    {STATUS_CONFIG[s].label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Edit Order Modal */}
      {editModalOpen && (
        <OrderModal
          order={order}
          onClose={() => setEditModalOpen(false)}
          onSaved={(saved) => {
            setEditModalOpen(false);
            setOrder(saved);
            loadData();
            showFeedback("Order details updated");
          }}
        />
      )}

      {/* Add / Edit Expense Modal */}
      {expenseModalOpen && (
        <ExpenseFormModal
          orderId={order.id}
          expense={editingExpense}
          onClose={() => setExpenseModalOpen(false)}
          onSaved={() => {
            setExpenseModalOpen(false);
            loadData();
            showFeedback("Expense saved");
          }}
        />
      )}

      {/* Copy Expenses Modal */}
      {copyModalOpen && (
        <CopyExpenseModal
          targetOrderId={order.id}
          onClose={() => setCopyModalOpen(false)}
          onCopied={() => {
            setCopyModalOpen(false);
            loadData();
            showFeedback("Expenses copied");
          }}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brown/70 p-4 backdrop-blur-sm animate-in fade-in">
          <div className="card-soft w-full max-w-md p-6 space-y-4 rounded-3xl bg-surface border border-border shadow-lift">
            <h3 className="font-serif text-xl font-medium text-text">
              Delete order #{order.order_code}?
            </h3>
            <p className="text-xs text-text-muted leading-relaxed">
              This will permanently delete this order and all its linked expense lines. This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="ghost" onClick={() => setDeleteConfirmOpen(false)}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={handleDelete}>
                Delete order
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ── Item Row Component for Left Column ─────────────────────────
function ItemRow({
  item,
  index,
  orderCode,
}: {
  item: CartItem;
  index: number;
  orderCode: string;
}) {
  const preview =
    item.kind === "product" || item.kind === "reference"
      ? item.image
      : item.kind === "gift"
      ? item.previewUrl
      : item.previewUrl || item.originalUrl;

  const handleDownloadOriginal = () => {
    if (item.kind === "frame" && item.originalUrl) {
      const a = document.createElement("a");
      a.href = item.originalUrl;
      a.download = `${orderCode}-photo-${index}.jpg`;
      a.target = "_blank";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  return (
    <div className="flex flex-col sm:flex-row items-start gap-4 rounded-2xl bg-ivory p-4 border border-border">
      {/* Photo Preview */}
      {preview ? (
        <a
          href={preview}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 group relative block"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={preview}
            alt={item.name}
            className="h-28 w-28 rounded-xl object-cover border border-border shadow-xs group-hover:opacity-90 transition"
          />
          <span className="absolute bottom-1.5 right-1.5 grid h-6 w-6 place-items-center rounded-full bg-surface/90 border border-border text-text shadow-xs">
            <ExternalLink className="h-3 w-3" />
          </span>
        </a>
      ) : (
        <div className="grid h-28 w-28 shrink-0 place-items-center rounded-xl bg-surface border border-border text-sage">
          <Package className="h-8 w-8" />
        </div>
      )}

      {/* Details */}
      <div className="min-w-0 flex-1 space-y-1.5 text-xs">
        <div className="flex items-center justify-between gap-2">
          <p className="font-sans font-semibold text-base text-text">
            {item.name} <span className="text-text-muted font-normal">× {item.quantity}</span>
          </p>
          <span className="font-sans font-semibold text-base text-text lining-nums tabular-nums">
            {formatINR(item.unitPrice * item.quantity)}
          </span>
        </div>

        {/* Frame specific preview details */}
        {item.kind === "frame" && (
          <div className="space-y-1 text-text mt-1">
            <p>
              <strong className="font-semibold">Style:</strong> {item.styleName} ·{" "}
              <strong className="font-semibold">Size:</strong> {item.sizeLabel} ({item.orientation})
              {item.mat ? " · With White Mat" : " · Full Bleed"}
            </p>
            {item.engraving && (
              <p>
                <strong className="font-semibold">Engraving:</strong> “{item.engraving}”
              </p>
            )}
            <p className="text-text-muted text-[11px]">
              Effective Print DPI: <span className="font-semibold text-text">{item.effectiveDpi || 300}</span>
            </p>

            {item.originalUrl ? (
              <div className="pt-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleDownloadOriginal}
                  className="h-8 gap-1.5 text-xs bg-surface"
                >
                  <Download className="h-3.5 w-3.5" /> Download Customer Photo (Full Res)
                </Button>
              </div>
            ) : (
              <p className="pt-1 text-terracotta font-medium">
                No high-res upload provided. Ask customer to send on WhatsApp.
              </p>
            )}
          </div>
        )}

        {/* Gift builder specific items list */}
        {item.kind === "gift" && (
          <div className="space-y-1 text-text mt-1">
            <p>
              <strong className="font-semibold">Box:</strong> {item.boxName} ({item.boxColor}) ·{" "}
              <strong className="font-semibold">Ribbon:</strong> {item.ribbonColor} ·{" "}
              <strong className="font-semibold">Shred:</strong> {item.fillerColor}
            </p>
            <div className="pt-1">
              <strong className="font-semibold text-[11px] uppercase tracking-wider text-text-muted">
                Curated items inside:
              </strong>
              <ul className="mt-1 space-y-0.5 list-disc pl-4 text-xs">
                {item.items.map((sub, i) => (
                  <li key={i}>{sub.name}</li>
                ))}
              </ul>
            </div>
            {item.note && (
              <p className="italic text-text-muted pt-1">Note: “{item.note}”</p>
            )}
          </div>
        )}

        {/* Product / Reference specific options & notes */}
        {(item.kind === "product" || item.kind === "reference") && (
          <div className="space-y-1 text-text mt-1">
            {item.kind === "product" && item.options && (
              <p className="text-text-muted">
                {Object.entries(item.options)
                  .map(([k, v]) => `${k}: ${v}`)
                  .join(" · ")}
              </p>
            )}
            {item.kind === "reference" && item.customValues && (
              <p className="text-text-muted">
                {Object.entries(item.customValues)
                  .map(([k, v]) => `${k}: ${v}`)
                  .join(" · ")}
              </p>
            )}
            {item.kind === "product" && item.note && (
              <p className="italic text-text-muted">Note: “{item.note}”</p>
            )}
            {item.kind === "reference" && item.notes && (
              <p className="italic text-text-muted">Customer Notes: “{item.notes}”</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function OrderDetailPage() {
  return (
    <AdminShell activeTab="orders">
      <Suspense
        fallback={
          <div className="grid min-h-[400px] place-items-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-sage border-t-transparent" />
          </div>
        }
      >
        <OrderDetailContent />
      </Suspense>
    </AdminShell>
  );
}
