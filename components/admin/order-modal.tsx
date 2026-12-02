"use client";

import { useState } from "react";
import { X, Trash2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { saveOrder } from "@/lib/local-db";
import { formatINR } from "@/lib/utils";
import type { Order, CartItem, OrderStatus, PaymentStatus } from "@/types";

const SOURCES = ["Website", "Instagram", "WhatsApp", "Walk-in", "Other"];
const PAYMENT_METHODS = ["Cash", "UPI", "Razorpay", "WhatsApp"];
const PAYMENT_STATUSES: { value: PaymentStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "paid", label: "Paid" },
  { value: "partly_paid", label: "Partly paid" },
  { value: "failed", label: "Failed" },
  { value: "whatsapp", label: "WhatsApp" },
];

const ORDER_STATUSES: { value: OrderStatus; label: string }[] = [
  { value: "new", label: "Order received" },
  { value: "making", label: "Making" },
  { value: "out_for_delivery", label: "Out for delivery" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

interface OrderModalProps {
  order: Order | null;
  onClose: () => void;
  onSaved: (savedOrder: Order) => void;
}

export function OrderModal({ order, onClose, onSaved }: OrderModalProps) {
  const [form, setForm] = useState({
    customer_name: order?.customer_name || "",
    customer_phone: order?.customer_phone || "",
    customer_email: order?.customer_email || "",
    address_line: order?.address_line || "",
    city: order?.city || "Kochi",
    pincode: order?.pincode || "",
    landmark: order?.landmark || "",
    delivery_date: order?.delivery_date || new Date().toISOString().slice(0, 10),
    time_slot: order?.time_slot || "10 AM – 1 PM",
    source: order?.source || "Website",
    payment_method: order?.payment_method || "UPI",
    payment_status: (order?.payment_status || "pending") as PaymentStatus,
    amount_paid: order?.amount_paid ?? (order?.payment_status === "paid" ? order.total : 0),
    order_status: (order?.order_status || "new") as OrderStatus,
    gift_message: order?.gift_message || "",
    internal_notes: order?.internal_notes || "",
    delivery_fee: order?.delivery_fee || 0,
  });

  const [items, setItems] = useState<CartItem[]>(
    order?.items && order.items.length > 0
      ? order.items
      : [
          {
            kind: "reference",
            key: "item-" + Date.now(),
            referenceId: "custom",
            slug: "custom-item",
            name: "Handmade Gift",
            unitPrice: 1500,
            quantity: 1,
          },
        ]
  );

  const addItemRow = () => {
    setItems((prev) => [
      ...prev,
      {
        kind: "reference",
        key: "item-" + Date.now() + Math.random(),
        referenceId: "custom",
        slug: "custom-item",
        name: "",
        unitPrice: 500,
        quantity: 1,
      },
    ]);
  };

  const updateItemRow = (idx: number, patch: Partial<CartItem>) => {
    setItems((prev) => {
      const copy = [...prev];
      copy[idx] = { ...copy[idx], ...patch } as CartItem;
      return copy;
    });
  };

  const removeItemRow = (idx: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const subtotal = items.reduce((s, i) => s + (i.unitPrice || 0) * (i.quantity || 1), 0);
  const total = subtotal + Number(form.delivery_fee || 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const orderCode =
      order?.order_code || `IV-${Math.floor(100000 + Math.random() * 900000)}`;

    const newOrder: Order = {
      id: order?.id || `ord-${Date.now()}`,
      order_code: orderCode,
      customer_name: form.customer_name.trim(),
      customer_phone: form.customer_phone.trim(),
      customer_email: form.customer_email?.trim() || null,
      address_line: form.address_line.trim(),
      city: form.city.trim(),
      pincode: form.pincode.trim(),
      landmark: form.landmark?.trim() || null,
      delivery_date: form.delivery_date,
      time_slot: form.time_slot,
      source: form.source,
      items,
      subtotal,
      delivery_fee: Number(form.delivery_fee || 0),
      total,
      payment_method: form.payment_method,
      payment_status: form.payment_status,
      amount_paid: Number(form.amount_paid || 0),
      order_status: form.order_status,
      gift_message: form.gift_message?.trim() || null,
      internal_notes: form.internal_notes?.trim() || "",
      created_at: order?.created_at || new Date().toISOString(),
      status_history: order?.status_history,
    };

    const saved = saveOrder(newOrder);
    onSaved(saved);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-brown/70 p-4 backdrop-blur-sm overflow-y-auto">
      <div className="card-soft w-full max-w-2xl my-8 p-6 space-y-6 max-h-[90vh] overflow-y-auto bg-surface border border-border rounded-3xl shadow-lift">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <h2 className="font-serif text-2xl text-text">
            {order ? `Edit Order #${order.order_code}` : "New Manual Order"}
          </h2>
          <button
            onClick={onClose}
            className="text-text-muted hover:text-text rounded-full p-1"
            aria-label="Close"
          >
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
              <Label>Delivery Date *</Label>
              <Input
                type="date"
                required
                value={form.delivery_date}
                onChange={(e) => setForm({ ...form, delivery_date: e.target.value })}
              />
            </div>
            <div>
              <Label>Time Slot</Label>
              <select
                value={form.time_slot}
                onChange={(e) => setForm({ ...form, time_slot: e.target.value })}
                className="w-full rounded-xl border border-border bg-surface p-2 text-sm text-text focus:border-sage focus:outline-none"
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
                className="w-full rounded-xl border border-border bg-surface p-2 text-sm text-text focus:border-sage focus:outline-none"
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
                className="inline-flex items-center gap-1 text-xs font-medium text-sage hover:text-sage-hover hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> Add Another Item
              </button>
            </div>

            <div className="space-y-2">
              {items.map((item, idx) => (
                <div key={idx} className="flex items-center gap-2 rounded-2xl bg-ivory p-3 border border-border">
                  <Input
                    placeholder="Item title"
                    required
                    value={item.name}
                    onChange={(e) => updateItemRow(idx, { name: e.target.value })}
                    className="flex-1"
                  />
                  <div className="w-28">
                    <Input
                      type="number"
                      placeholder="Price (₹)"
                      required
                      min={0}
                      value={item.unitPrice}
                      onChange={(e) => updateItemRow(idx, { unitPrice: Number(e.target.value) })}
                    />
                  </div>
                  <div className="w-20">
                    <Input
                      type="number"
                      placeholder="Qty"
                      min={1}
                      required
                      value={item.quantity}
                      onChange={(e) => updateItemRow(idx, { quantity: Number(e.target.value) })}
                    />
                  </div>
                  {items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeItemRow(idx)}
                      className="p-1.5 text-text-muted hover:text-destructive rounded-lg"
                      aria-label="Remove item"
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
                className="w-full rounded-xl border border-border bg-surface p-2 text-sm text-text focus:border-sage focus:outline-none"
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
                className="w-full rounded-xl border border-border bg-surface p-2 text-sm text-text focus:border-sage focus:outline-none"
              >
                {PAYMENT_STATUSES.map((ps) => (
                  <option key={ps.value} value={ps.value}>
                    {ps.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label>Order Status</Label>
              <select
                value={form.order_status}
                onChange={(e) => setForm({ ...form, order_status: e.target.value as OrderStatus })}
                className="w-full rounded-xl border border-border bg-surface p-2 text-sm text-text focus:border-sage focus:outline-none"
              >
                {ORDER_STATUSES.map((os) => (
                  <option key={os.value} value={os.value}>
                    {os.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Gift message & internal notes */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>Gift Message (for customer)</Label>
              <Input
                placeholder="Optional gift note card message"
                value={form.gift_message}
                onChange={(e) => setForm({ ...form, gift_message: e.target.value })}
              />
            </div>
            <div>
              <Label>Internal Studio Notes</Label>
              <Input
                placeholder="Staff notes, delivery instructions, etc."
                value={form.internal_notes}
                onChange={(e) => setForm({ ...form, internal_notes: e.target.value })}
              />
            </div>
          </div>

          {/* Total display */}
          <div className="flex items-center justify-between rounded-2xl bg-sage-soft p-4 border border-sage/30">
            <span className="font-sans font-medium text-text">Calculated Total</span>
            <span className="font-sans text-2xl font-semibold text-sage lining-nums tabular-nums">
              {formatINR(total)}
            </span>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-border">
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
