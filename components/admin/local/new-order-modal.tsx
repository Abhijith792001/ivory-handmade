"use client";
import { useState } from "react";
import { X, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { formatINR, isoDateFromToday, normalisePhone, orderCode, uid } from "@/lib/utils";
import type { CartItem, Order, OrderSource, AdminPaymentMethod, OrderStatus, PaymentStatus } from "@/types";
import { useLocalStore } from "@/store/local-store";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (order: Order) => void;
}

export function NewOrderModal({ isOpen, onClose, onCreated }: Props) {
  const references = useLocalStore((s) => s.references);
  const saveExpense = useLocalStore((s) => s.saveExpense);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [city, setCity] = useState("Kochi");
  const [pincode, setPincode] = useState("682036");
  const [landmark, setLandmark] = useState("");
  const [deliveryDate, setDeliveryDate] = useState(isoDateFromToday(2));
  const [timeSlot, setTimeSlot] = useState("10 AM – 1 PM");
  const [source, setSource] = useState<OrderSource>("Instagram");
  const [paymentMethod, setPaymentMethod] = useState<AdminPaymentMethod>("UPI");
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>("paid");
  const [orderStatus, setOrderStatus] = useState<OrderStatus>("new");
  const [deliveryFee, setDeliveryFee] = useState<number>(0);
  const [giftMessage, setGiftMessage] = useState("");

  // Items list
  const [items, setItems] = useState<CartItem[]>([]);
  // Quick item builder inputs
  const [itemType, setItemType] = useState<"reference" | "custom">("reference");
  const [selectedRefId, setSelectedRefId] = useState(references[0]?.id || "");
  const activeRefId = references.some((r) => r.id === selectedRefId) ? selectedRefId : (references[0]?.id || "");
  const [customTitle, setCustomTitle] = useState("");
  const [customPrice, setCustomPrice] = useState<number>(500);
  const [itemQty, setItemQty] = useState<number>(1);
  const [itemNote, setItemNote] = useState("");

  if (!isOpen) return null;

  const handleAddItem = () => {
    if (itemType === "reference") {
      const ref = references.find((r) => r.id === activeRefId);
      if (!ref) return;
      const unitPrice = ref.price || 0;
      const newItem: CartItem = {
        kind: "reference",
        key: uid("ref-item-"),
        referenceId: ref.id,
        slug: ref.slug,
        name: ref.title,
        image: ref.images[0],
        unitPrice,
        quantity: Math.max(1, itemQty),
        note: itemNote.trim() || undefined,
      };
      setItems((prev) => [...prev, newItem]);
    } else {
      if (!customTitle.trim()) return;
      const newItem: CartItem = {
        kind: "product",
        key: uid("custom-item-"),
        productId: uid("cust-"),
        slug: "custom-order",
        name: customTitle.trim(),
        unitPrice: Math.max(0, customPrice),
        quantity: Math.max(1, itemQty),
        options: {},
        note: itemNote.trim() || undefined,
      };
      setItems((prev) => [...prev, newItem]);
    }

    setCustomTitle("");
    setItemNote("");
    setItemQty(1);
  };

  const removeItem = (idx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const subtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const total = subtotal + Number(deliveryFee || 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !customerPhone.trim()) {
      alert("Please enter customer name and phone.");
      return;
    }
    if (items.length === 0) {
      alert("Please add at least one item to the order.");
      return;
    }

    const code = orderCode();
    const orderId = uid("ord-");
    const newOrder: Order = {
      id: orderId,
      order_code: code,
      customer_name: customerName.trim(),
      customer_phone: normalisePhone(customerPhone) || customerPhone.trim(),
      customer_email: customerEmail.trim() || null,
      address_line: addressLine.trim() || "Local Studio Pickup",
      city: city.trim() || "Kochi",
      pincode: pincode.trim() || "682036",
      landmark: landmark.trim() || null,
      delivery_date: deliveryDate,
      time_slot: timeSlot,
      items,
      subtotal,
      delivery_fee: Number(deliveryFee || 0),
      total,
      payment_method: paymentMethod,
      payment_status: paymentStatus,
      order_status: orderStatus,
      source,
      gift_message: giftMessage.trim() || null,
      created_at: new Date().toISOString(),
    };

    // Auto-seed default expenses from reference items
    items.forEach((it) => {
      if (it.kind === "reference") {
        const refObj = references.find((r) => r.id === it.referenceId);
        if (refObj?.defaultCost && refObj.defaultCost.length > 0) {
          refObj.defaultCost.forEach((cost) => {
            saveExpense({
              id: uid("exp-auto-"),
              orderId,
              categoryId: cost.categoryId,
              description: `${cost.description} (${it.name})`,
              amount: cost.amount,
              quantity: cost.quantity * it.quantity,
              spentOn: deliveryDate,
              createdAt: new Date().toISOString(),
            });
          });
        }
      }
    });

    onCreated(newOrder);
    setCustomerName("");
    setCustomerPhone("");
    setCustomerEmail("");
    setAddressLine("");
    setLandmark("");
    setDeliveryFee(0);
    setGiftMessage("");
    setItems([]);
    setCustomTitle("");
    setItemNote("");
    setItemQty(1);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-2xl rounded-3xl bg-ivory border border-brown/15 p-6 sm:p-8 shadow-soft max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 rounded-full p-1.5 text-muted hover:text-brown"
        >
          <X className="h-5 w-5" />
        </button>

        <h2 className="font-serif text-2xl text-brown">Create New Order</h2>
        <p className="text-[13px] text-muted">
          Add custom orders from Instagram DMs, WhatsApp chats, or walk-ins.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {/* Customer info */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <Label className="text-[13px]">Customer Name *</Label>
              <Input
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Maya Nair"
                className="bg-cream border-brown/15"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[13px]">Phone *</Label>
              <Input
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="10-digit mobile"
                className="bg-cream border-brown/15"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1 sm:col-span-2">
              <Label className="text-[13px]">Delivery Address</Label>
              <Input
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
                placeholder="House, Street, Area"
                className="bg-cream border-brown/15"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[13px]">City</Label>
              <Input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Kochi"
                className="bg-cream border-brown/15"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1">
              <Label className="text-[13px]">Pincode</Label>
              <Input
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="682036"
                className="bg-cream border-brown/15"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[13px]">Delivery Date</Label>
              <Input
                type="date"
                value={deliveryDate}
                onChange={(e) => setDeliveryDate(e.target.value)}
                className="bg-cream border-brown/15"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[13px]">Time Slot</Label>
              <Select
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                className="bg-cream border-brown/15"
              >
                <option value="10 AM – 1 PM">10 AM – 1 PM</option>
                <option value="1 PM – 4 PM">1 PM – 4 PM</option>
                <option value="4 PM – 7 PM">4 PM – 7 PM</option>
                <option value="7 PM – 9 PM">7 PM – 9 PM</option>
              </Select>
            </div>
          </div>

          {/* Source & Payment */}
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="space-y-1">
              <Label className="text-[13px]">Order Source</Label>
              <Select
                value={source}
                onChange={(e) => setSource(e.target.value as OrderSource)}
                className="bg-cream border-brown/15"
              >
                <option value="Instagram">Instagram</option>
                <option value="WhatsApp">WhatsApp</option>
                <option value="Website">Website</option>
                <option value="Walk-in">Walk-in</option>
                <option value="Other">Other</option>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-[13px]">Payment Method</Label>
              <Select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as AdminPaymentMethod)}
                className="bg-cream border-brown/15"
              >
                <option value="UPI">UPI</option>
                <option value="Cash">Cash</option>
                <option value="Razorpay">Razorpay</option>
                <option value="WhatsApp">WhatsApp</option>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-[13px]">Payment Status</Label>
              <Select
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                className="bg-cream border-brown/15"
              >
                <option value="paid">Paid</option>
                <option value="pending">Pending</option>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-[13px]">Order Status</Label>
              <Select
                value={orderStatus}
                onChange={(e) => setOrderStatus(e.target.value as OrderStatus)}
                className="bg-cream border-brown/15"
              >
                <option value="new">New</option>
                <option value="making">Making</option>
                <option value="out_for_delivery">Out for delivery</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
              </Select>
            </div>
          </div>

          {/* Items Section */}
          <div className="rounded-2xl border border-brown/15 bg-cream/50 p-4 space-y-4">
            <h3 className="font-serif text-lg text-brown">Order Items</h3>

            {/* List of items */}
            {items.length > 0 && (
              <div className="space-y-2">
                {items.map((it, idx) => (
                  <div
                    key={it.key}
                    className="flex items-center justify-between rounded-xl bg-ivory p-3 border border-brown/10 text-[14px]"
                  >
                    <div>
                      <span className="font-medium">{it.name}</span>{" "}
                      <span className="text-muted">× {it.quantity}</span>
                      {"note" in it && it.note && <p className="text-[12px] text-muted italic">“{String(it.note)}”</p>}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-medium">{formatINR(it.unitPrice * it.quantity)}</span>
                      <button
                        type="button"
                        onClick={() => removeItem(idx)}
                        className="text-muted hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Add new item builder */}
            <div className="rounded-xl bg-ivory p-3 border border-brown/10 space-y-3">
              <div className="flex gap-4 text-[13px]">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="itemType"
                    checked={itemType === "reference"}
                    onChange={() => setItemType("reference")}
                  />
                  Reference Design
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="itemType"
                    checked={itemType === "custom"}
                    onChange={() => setItemType("custom")}
                  />
                  Custom Item / Price
                </label>
              </div>

              {itemType === "reference" ? (
                <div>
                  <Label className="text-[12px]">Choose Design</Label>
                  <Select
                    value={activeRefId}
                    onChange={(e) => setSelectedRefId(e.target.value)}
                    className="bg-cream border-brown/15 text-[13px]"
                  >
                    {references.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.title} ({r.price !== null ? formatINR(r.price) : "Price on request"})
                      </option>
                    ))}
                  </Select>
                </div>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  <div>
                    <Label className="text-[12px]">Item Name</Label>
                    <Input
                      placeholder="e.g. Custom A4 Couple Photo Frame"
                      value={customTitle}
                      onChange={(e) => setCustomTitle(e.target.value)}
                      className="bg-cream border-brown/15 text-[13px]"
                    />
                  </div>
                  <div>
                    <Label className="text-[12px]">Price (₹)</Label>
                    <Input
                      type="number"
                      value={customPrice}
                      onChange={(e) => setCustomPrice(Number(e.target.value))}
                      className="bg-cream border-brown/15 text-[13px]"
                    />
                  </div>
                </div>
              )}

              <div className="grid gap-2 sm:grid-cols-3">
                <div>
                  <Label className="text-[12px]">Quantity</Label>
                  <Input
                    type="number"
                    min={1}
                    value={itemQty}
                    onChange={(e) => setItemQty(Number(e.target.value))}
                    className="bg-cream border-brown/15 text-[13px]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label className="text-[12px]">Notes / Customisations</Label>
                  <Input
                    placeholder="Names, ribbon colour, etc."
                    value={itemNote}
                    onChange={(e) => setItemNote(e.target.value)}
                    className="bg-cream border-brown/15 text-[13px]"
                  />
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddItem}
                className="w-full text-sage-dark border-sage-dark hover:bg-sage-50"
              >
                <Plus className="h-4 w-4 mr-1" /> Add this item to order
              </Button>
            </div>
          </div>

          {/* Pricing summary */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <Label className="text-[13px]">Delivery Fee (₹)</Label>
              <Input
                type="number"
                value={deliveryFee}
                onChange={(e) => setDeliveryFee(Number(e.target.value))}
                className="bg-cream border-brown/15"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[13px]">Gift message</Label>
              <Input
                placeholder="Optional card note"
                value={giftMessage}
                onChange={(e) => setGiftMessage(e.target.value)}
                className="bg-cream border-brown/15"
              />
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-brown/15 pt-4">
            <div>
              <p className="text-[13px] text-muted">Subtotal: {formatINR(subtotal)}</p>
              <p className="font-serif text-2xl text-brown">Total: {formatINR(total)}</p>
            </div>
            <div className="flex gap-2">
              <Button type="button" variant="ghost" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" size="lg" className="rounded-full px-6">
                Save Order
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
