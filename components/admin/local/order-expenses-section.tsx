"use client";
import { useState } from "react";
import { Plus, Trash2, Copy, Receipt, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { formatINR, isoDateFromToday, uid } from "@/lib/utils";
import type { Order } from "@/types";
import { useLocalStore } from "@/store/local-store";
import { compressReceiptImage } from "@/lib/image-compress";

interface Props {
  order: Order;
}

export function OrderExpensesSection({ order }: Props) {
  const allExpenses = useLocalStore((s) => s.expenses);
  const categories = useLocalStore((s) => s.expenseCategories);
  const orders = useLocalStore((s) => s.orders);
  const saveExpense = useLocalStore((s) => s.saveExpense);
  const deleteExpense = useLocalStore((s) => s.deleteExpense);

  const orderExpenses = allExpenses.filter((e) => e.orderId === order.id);

  // Add line form
  const [catId, setCatId] = useState(categories[0]?.id || "cat-flowers");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState<number>(100);
  const [quantity, setQuantity] = useState<number>(1);
  const [receiptImage, setReceiptImage] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  // Copy from previous order modal
  const [showCopyModal, setShowCopyModal] = useState(false);
  const [selectedPrevOrderId, setSelectedPrevOrderId] = useState("");

  const totalExpense = orderExpenses.reduce((sum, e) => sum + e.amount * e.quantity, 0);
  const revenue = order.total;
  const profit = revenue - totalExpense;
  const marginPct = revenue > 0 ? Math.round((profit / revenue) * 100) : 0;

  const handleReceiptUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const dataUrl = await compressReceiptImage(file);
      setReceiptImage(dataUrl);
    } catch {
      alert("Could not process receipt image.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() || amount <= 0) return;

    saveExpense({
      id: uid("exp-"),
      orderId: order.id,
      categoryId: catId,
      description: description.trim(),
      amount: Number(amount),
      quantity: Number(quantity || 1),
      spentOn: isoDateFromToday(0),
      receiptImage,
      createdAt: new Date().toISOString(),
    });

    setDescription("");
    setAmount(100);
    setQuantity(1);
    setReceiptImage(null);
  };

  const handleCopyExpenses = () => {
    if (!selectedPrevOrderId) return;
    const prevList = allExpenses.filter((e) => e.orderId === selectedPrevOrderId);
    if (prevList.length === 0) {
      alert("No expenses found on that order.");
      return;
    }

    prevList.forEach((e) => {
      saveExpense({
        id: uid("exp-copy-"),
        orderId: order.id,
        categoryId: e.categoryId,
        description: e.description,
        amount: e.amount,
        quantity: e.quantity,
        spentOn: isoDateFromToday(0),
        createdAt: new Date().toISOString(),
      });
    });

    setShowCopyModal(false);
  };

  return (
    <div className="mt-8 rounded-2xl bg-cream/70 p-5 sm:p-6 border border-brown/15 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-serif text-xl text-brown">Order Expenses & Profit</h3>
          <p className="text-[13px] text-muted">
            Track materials, florals, frames, printing and delivery costs for this order.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setShowCopyModal(true)}
          className="text-brown border-brown/20 hover:bg-ivory"
        >
          <Copy className="h-3.5 w-3.5 mr-1.5" /> Copy from previous order
        </Button>
      </div>

      {/* Summary Card */}
      <div className="grid grid-cols-2 gap-4 rounded-xl bg-ivory p-4 border border-brown/10 sm:grid-cols-4">
        <div>
          <span className="text-[12px] text-muted uppercase">Revenue</span>
          <p className="font-serif text-xl text-brown">{formatINR(revenue)}</p>
        </div>
        <div>
          <span className="text-[12px] text-muted uppercase">Total Costs</span>
          <p className="font-serif text-xl text-[#8A3B1E]">{formatINR(totalExpense)}</p>
        </div>
        <div>
          <span className="text-[12px] text-muted uppercase">Net Profit</span>
          <p className={`font-serif text-xl font-medium ${profit >= 0 ? "text-sage-dark" : "text-destructive"}`}>
            {formatINR(profit)}
          </p>
        </div>
        <div>
          <span className="text-[12px] text-muted uppercase">Margin</span>
          <p className={`font-serif text-xl ${profit >= 0 ? "text-sage-dark" : "text-destructive"}`}>
            {marginPct}%
          </p>
        </div>
      </div>

      {/* Expenses List */}
      {orderExpenses.length === 0 ? (
        <p className="text-[13px] text-muted italic">
          No expenses recorded yet for this order. Add material costs below.
        </p>
      ) : (
        <div className="divide-y divide-brown/10 rounded-xl bg-ivory border border-brown/10 overflow-hidden">
          {orderExpenses.map((exp) => {
            const catName = categories.find((c) => c.id === exp.categoryId)?.name || "General";
            const lineTotal = exp.amount * exp.quantity;
            return (
              <div key={exp.id} className="flex flex-wrap items-center justify-between gap-3 p-3.5 text-[14px]">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <span className="shrink-0 rounded-full bg-beige/40 px-2.5 py-0.5 text-[11px] font-medium text-brown">
                    {catName}
                  </span>
                  <div className="min-w-0">
                    <p className="text-brown font-medium">{exp.description}</p>
                    <p className="text-[12px] text-muted">
                      {formatINR(exp.amount)} × {exp.quantity} · {exp.spentOn}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  {exp.receiptImage && (
                    <a
                      href={exp.receiptImage}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sage-dark hover:underline flex items-center text-[12px]"
                      title="View bill photo"
                    >
                      <Receipt className="h-4 w-4 mr-1" /> Bill
                    </a>
                  )}
                  <span className="font-medium text-brown">{formatINR(lineTotal)}</span>
                  <button
                    onClick={() => deleteExpense(exp.id)}
                    className="text-muted hover:text-destructive p-1"
                    title="Remove expense"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add expense row */}
      <form onSubmit={handleAddExpense} className="rounded-xl bg-ivory p-4 border border-brown/10 space-y-3">
        <p className="text-[13px] font-medium text-brown">Add Expense Line</p>
        <div className="grid gap-3 sm:grid-cols-5">
          <div>
            <Label className="text-[12px]">Category</Label>
            <Select
              value={catId}
              onChange={(e) => setCatId(e.target.value)}
              className="bg-cream border-brown/15 text-[13px]"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="sm:col-span-2">
            <Label className="text-[12px]">Description</Label>
            <Input
              required
              placeholder="e.g. Baby's breath stems, A4 Pine frame"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="bg-cream border-brown/15 text-[13px]"
            />
          </div>
          <div>
            <Label className="text-[12px]">Unit Cost (₹)</Label>
            <Input
              type="number"
              min={1}
              required
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="bg-cream border-brown/15 text-[13px]"
            />
          </div>
          <div>
            <Label className="text-[12px]">Qty</Label>
            <Input
              type="number"
              min={1}
              required
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              className="bg-cream border-brown/15 text-[13px]"
            />
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pt-1">
          <div className="flex items-center gap-2">
            <label className="cursor-pointer inline-flex items-center gap-1.5 text-[12px] text-muted hover:text-brown">
              <Upload className="h-3.5 w-3.5" />
              {receiptImage ? "Bill photo attached" : "Attach receipt photo"}
              <input type="file" accept="image/*" onChange={handleReceiptUpload} className="hidden" />
            </label>
            {uploading && <span className="text-[11px] text-muted">Compressing...</span>}
            {receiptImage && (
              <button
                type="button"
                onClick={() => setReceiptImage(null)}
                className="text-[11px] text-destructive hover:underline"
              >
                Remove
              </button>
            )}
          </div>

          <Button type="submit" size="sm" className="rounded-full">
            <Plus className="h-3.5 w-3.5 mr-1" /> Add Expense
          </Button>
        </div>
      </form>

      {/* Copy modal */}
      {showCopyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-ivory p-6 border border-brown/15 shadow-soft space-y-4">
            <h4 className="font-serif text-xl text-brown">Copy Expenses From Another Order</h4>
            <p className="text-[13px] text-ink">
              Choose an existing order to duplicate its expense lines into this order.
            </p>

            <Select
              value={selectedPrevOrderId}
              onChange={(e) => setSelectedPrevOrderId(e.target.value)}
              className="bg-cream border-brown/15"
            >
              <option value="">Select an order...</option>
              {orders
                .filter((o) => o.id !== order.id)
                .map((o) => (
                  <option key={o.id} value={o.id}>
                    #{o.order_code} · {o.customer_name} ({formatINR(o.total)})
                  </option>
                ))}
            </Select>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" size="sm" onClick={() => setShowCopyModal(false)}>
                Cancel
              </Button>
              <Button size="sm" onClick={handleCopyExpenses} disabled={!selectedPrevOrderId}>
                Copy Lines
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
