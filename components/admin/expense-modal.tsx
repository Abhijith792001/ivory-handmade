"use client";

import { useState } from "react";
import { X, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import {
  saveExpense,
  listExpenseCategories,
  listOrders,
  listExpenses,
  copyExpensesFromOrder,
} from "@/lib/local-db";
import { formatINR } from "@/lib/utils";
import type { Expense, ExpenseCategory } from "@/types/references";

interface ExpenseFormModalProps {
  orderId: string | null;
  expense: Expense | null;
  onClose: () => void;
  onSaved: () => void;
}

export function ExpenseFormModal({
  orderId,
  expense,
  onClose,
  onSaved,
}: ExpenseFormModalProps) {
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-brown/70 p-4 backdrop-blur-sm animate-in fade-in">
      <div className="card-soft w-full max-w-md p-6 space-y-5 rounded-3xl bg-surface border border-border shadow-lift">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <h3 className="font-serif text-xl text-text">
            {expense ? "Edit Expense" : orderId ? "Add Order Expense" : "Add General Expense"}
          </h3>
          <button onClick={onClose} className="text-text-muted hover:text-text rounded-full p-1">
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && <p className="text-xs text-destructive">{error}</p>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Category</Label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className="w-full rounded-2xl border border-border bg-surface p-2 text-sm text-text focus:border-sage focus:outline-none"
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
            <Label>Receipt Photo (optional)</Label>
            <label className="mt-1 flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border p-3 hover:bg-ivory transition">
              <Upload className="h-4 w-4 text-sage" />
              <span className="text-xs text-text">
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
                  className="h-12 w-12 rounded-xl object-cover border border-border"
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

          <div className="flex items-center justify-between rounded-2xl bg-sage-soft p-3 text-sm border border-sage/20">
            <span className="text-text-muted">Line Total:</span>
            <span className="font-sans text-lg font-semibold text-text lining-nums tabular-nums">
              {formatINR(amount * quantity)}
            </span>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-border">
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

interface CopyExpenseModalProps {
  targetOrderId: string;
  onClose: () => void;
  onCopied: () => void;
}

export function CopyExpenseModal({
  targetOrderId,
  onClose,
  onCopied,
}: CopyExpenseModalProps) {
  const [sourceOrderId, setSourceOrderId] = useState("");
  const orders = listOrders();
  const allExpenses = listExpenses();

  const expenseCounts = new Map<string, number>();
  for (const exp of allExpenses) {
    if (exp.orderId) {
      expenseCounts.set(exp.orderId, (expenseCounts.get(exp.orderId) || 0) + 1);
    }
  }

  const handleCopy = () => {
    if (!sourceOrderId) return;
    copyExpensesFromOrder(targetOrderId, sourceOrderId);
    onCopied();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-brown/70 p-4 backdrop-blur-sm animate-in fade-in">
      <div className="card-soft w-full max-w-md p-6 space-y-4 rounded-3xl bg-surface border border-border shadow-lift">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <h3 className="font-serif text-xl text-text">Copy Expenses</h3>
          <button onClick={onClose} className="text-text-muted hover:text-text rounded-full p-1">
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="text-xs text-text-muted">
          Select a previous order to copy its expense line items into this order.
        </p>

        <select
          value={sourceOrderId}
          onChange={(e) => setSourceOrderId(e.target.value)}
          className="w-full rounded-2xl border border-border bg-surface p-2.5 text-xs font-medium text-text focus:border-sage focus:outline-none"
        >
          <option value="">Select source order...</option>
          {orders
            .filter((o) => o.id !== targetOrderId && o.order_code !== targetOrderId)
            .map((o) => {
              const count = expenseCounts.get(o.id) || 0;
              return (
                <option key={o.id} value={o.id}>
                  #{o.order_code} - {o.customer_name} ({count} expenses)
                </option>
              );
            })}
        </select>

        <div className="flex justify-end gap-3 pt-2 border-t border-border">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={!sourceOrderId} onClick={handleCopy}>
            Copy Expenses
          </Button>
        </div>
      </div>
    </div>
  );
}
