"use client";
import { useMemo, useState } from "react";
import { Plus, Trash2, Receipt, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { formatINR, isoDateFromToday } from "@/lib/utils";
import { useLocalStore } from "@/store/local-store";
import { compressReceiptImage } from "@/lib/image-compress";

export function LocalExpensesPanel() {
  const expenses = useLocalStore((s) => s.expenses);
  const orders = useLocalStore((s) => s.orders);
  const categories = useLocalStore((s) => s.expenseCategories);
  const saveExpense = useLocalStore((s) => s.saveExpense);
  const deleteExpense = useLocalStore((s) => s.deleteExpense);

  const [monthFilter, setMonthFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState<"all" | "order" | "general">("all");

  // New general expense modal / form
  const [showAddForm, setShowAddForm] = useState(false);
  const [catId, setCatId] = useState(categories[0]?.id || "cat-other");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState<number>(500);
  const [quantity, setQuantity] = useState<number>(1);
  const [spentOn, setSpentOn] = useState(() => isoDateFromToday(0));
  const [receiptImage, setReceiptImage] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    expenses.forEach((e) => {
      if (e.spentOn) set.add(e.spentOn.slice(0, 7));
    });
    return Array.from(set).sort().reverse();
  }, [expenses]);

  const filteredExpenses = useMemo(() => {
    return expenses.filter((e) => {
      if (monthFilter !== "all" && !e.spentOn.startsWith(monthFilter)) return false;
      if (categoryFilter !== "all" && e.categoryId !== categoryFilter) return false;
      if (typeFilter === "order" && !e.orderId) return false;
      if (typeFilter === "general" && e.orderId) return false;
      return true;
    });
  }, [expenses, monthFilter, categoryFilter, typeFilter]);

  const totalSum = filteredExpenses.reduce((s, e) => s + e.amount * e.quantity, 0);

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

  const handleAddGeneralExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() || amount <= 0) return;

    saveExpense({
      id: `exp-gen-${Date.now()}`,
      orderId: null, // general expense
      categoryId: catId,
      description: description.trim(),
      amount: Number(amount),
      quantity: Number(quantity || 1),
      spentOn,
      receiptImage,
      createdAt: new Date().toISOString(),
    });

    setDescription("");
    setAmount(500);
    setQuantity(1);
    setReceiptImage(null);
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl text-brown">Expenses</h1>
          <p className="text-[13px] text-muted">
            Track order materials and general studio expenses (ads, ribbon stock, tools).
          </p>
        </div>
        <Button onClick={() => setShowAddForm(true)} className="rounded-full shadow-soft">
          <Plus className="h-4 w-4 mr-2" /> Add General Expense
        </Button>
      </div>

      {/* Add General Expense Modal */}
      {showAddForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-ivory p-6 sm:p-8 border border-brown/15 shadow-soft space-y-4">
            <h3 className="font-serif text-2xl text-brown">Add General Expense</h3>
            <p className="text-[13px] text-muted">
              Add studio expenses not tied to a specific order (Instagram ads, bulk ribbons, wax heater, tools).
            </p>

            <form onSubmit={handleAddGeneralExpense} className="space-y-4 pt-2">
              <div className="grid gap-3 sm:grid-cols-2">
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
                <div>
                  <Label className="text-[12px]">Date Spent</Label>
                  <Input
                    type="date"
                    required
                    value={spentOn}
                    onChange={(e) => setSpentOn(e.target.value)}
                    className="bg-cream border-brown/15 text-[13px]"
                  />
                </div>
              </div>

              <div>
                <Label className="text-[12px]">Description</Label>
                <Input
                  required
                  placeholder="e.g. Meta Ads campaign, 10 spools sage chiffon ribbon"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="bg-cream border-brown/15 text-[13px]"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label className="text-[12px]">Amount (₹)</Label>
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
                  <Label className="text-[12px]">Quantity</Label>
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

              <div className="flex items-center gap-2 pt-1">
                <label className="cursor-pointer inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-brown">
                  <Upload className="h-4 w-4" />
                  {receiptImage ? "Receipt photo attached" : "Attach bill or receipt photo"}
                  <input type="file" accept="image/*" onChange={handleReceiptUpload} className="hidden" />
                </label>
                {uploading && <span className="text-[12px] text-muted">Compressing...</span>}
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-brown/10">
                <Button type="button" variant="ghost" onClick={() => setShowAddForm(false)}>
                  Cancel
                </Button>
                <Button type="submit" className="rounded-full px-6">
                  Save Expense
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Filter toolbar */}
      <div className="grid gap-3 rounded-2xl bg-ivory p-4 border border-brown/10 sm:grid-cols-3">
        <Select
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
          className="bg-cream border-brown/15 text-[13px]"
        >
          <option value="all">All months</option>
          {availableMonths.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </Select>

        <Select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="bg-cream border-brown/15 text-[13px]"
        >
          <option value="all">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>

        <Select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as any)}
          className="bg-cream border-brown/15 text-[13px]"
        >
          <option value="all">Order & General expenses</option>
          <option value="order">Order expenses only</option>
          <option value="general">General studio expenses only</option>
        </Select>
      </div>

      {/* Total Banner */}
      <div className="flex items-center justify-between rounded-xl bg-cream/70 px-5 py-3 border border-brown/10">
        <span className="text-[13px] text-muted">
          Showing {filteredExpenses.length} expense lines
        </span>
        <span className="font-serif text-lg text-brown">
          Total: <span className="font-semibold">{formatINR(totalSum)}</span>
        </span>
      </div>

      {/* List */}
      {filteredExpenses.length === 0 ? (
        <div className="rounded-2xl bg-ivory p-12 text-center border border-brown/10">
          <p className="font-serif text-xl text-brown">No expenses recorded for this filter</p>
        </div>
      ) : (
        <div className="divide-y divide-brown/10 rounded-2xl bg-ivory border border-brown/15 shadow-soft overflow-hidden">
          {filteredExpenses.map((exp) => {
            const catName = categories.find((c) => c.id === exp.categoryId)?.name || "General";
            const order = exp.orderId ? orders.find((o) => o.id === exp.orderId) : null;
            const lineTotal = exp.amount * exp.quantity;

            return (
              <div key={exp.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-[14px]">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <span className="shrink-0 rounded-full bg-beige/40 px-2.5 py-1 text-[11px] font-medium text-brown">
                    {catName}
                  </span>
                  <div className="min-w-0">
                    <p className="font-medium text-brown">{exp.description}</p>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-muted">
                      <span>{exp.spentOn}</span>
                      <span>·</span>
                      {order ? (
                        <span className="text-sage-dark font-medium">Order #{order.order_code} ({order.customer_name})</span>
                      ) : (
                        <span className="text-muted italic">General Studio Expense</span>
                      )}
                      <span>·</span>
                      <span>{formatINR(exp.amount)} × {exp.quantity}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  {exp.receiptImage && (
                    <a
                      href={exp.receiptImage}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sage-dark hover:underline flex items-center text-[12px]"
                      title="View bill"
                    >
                      <Receipt className="h-4 w-4 mr-1" /> Bill
                    </a>
                  )}
                  <span className="font-serif text-lg text-brown">{formatINR(lineTotal)}</span>
                  <button
                    onClick={() => {
                      if (confirm("Delete this expense line?")) {
                        deleteExpense(exp.id);
                      }
                    }}
                    className="text-muted hover:text-destructive p-1"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
