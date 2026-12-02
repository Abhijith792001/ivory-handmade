"use client";
import { useMemo, useState } from "react";
import { Search, Plus, MessageCircle, ChevronDown, ChevronUp, Trash2, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { formatDate, formatINR } from "@/lib/utils";
import { waLink } from "@/lib/whatsapp";
import type { Order, OrderStatus } from "@/types";
import { useLocalStore } from "@/store/local-store";
import { NewOrderModal } from "./new-order-modal";
import { OrderExpensesSection } from "./order-expenses-section";

const statusColor: Record<string, string> = {
  new: "bg-beige/60 text-brown",
  making: "bg-sage-50 text-sage-dark",
  out_for_delivery: "bg-[#E6EEF2] text-[#36586B]",
  delivered: "bg-sage-dark text-ivory",
  cancelled: "bg-[#F6E1D6] text-[#8A3B1E]",
};

export function LocalOrdersPanel() {
  const orders = useLocalStore((s) => s.orders);
  const saveOrder = useLocalStore((s) => s.saveOrder);
  const deleteOrder = useLocalStore((s) => s.deleteOrder);
  const updateOrderStatus = useLocalStore((s) => s.updateOrderStatus);
  const updatePaymentStatus = useLocalStore((s) => s.updatePaymentStatus);
  const saveReference = useLocalStore((s) => s.saveReference);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [monthFilter, setMonthFilter] = useState("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [isNewOrderOpen, setIsNewOrderOpen] = useState(false);

  // Available months from orders
  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    orders.forEach((o) => {
      if (o.created_at) {
        set.add(o.created_at.slice(0, 7)); // YYYY-MM
      }
    });
    return Array.from(set).sort().reverse();
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (statusFilter !== "all" && o.order_status !== statusFilter) return false;
      if (sourceFilter !== "all" && (o.source || "Website") !== sourceFilter) return false;
      if (monthFilter !== "all" && !o.created_at.startsWith(monthFilter)) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const codeMatch = o.order_code.toLowerCase().includes(q);
        const nameMatch = o.customer_name.toLowerCase().includes(q);
        const phoneMatch = o.customer_phone.includes(q);
        const cityMatch = o.city.toLowerCase().includes(q);
        if (!codeMatch && !nameMatch && !phoneMatch && !cityMatch) return false;
      }
      return true;
    });
  }, [orders, statusFilter, sourceFilter, monthFilter, search]);

  const handleAddToReferences = (order: Order) => {
    const slug = `client-work-${order.order_code.toLowerCase()}-${Date.now().toString(36).slice(2, 6)}`;
    const title = `Bespoke Order #${order.order_code} (${order.items[0]?.name || "Custom Commission"})`;

    // Filter out customer uploaded photos from becoming public automatically!
    // Only use public product image or fallback studio image.
    const images: string[] = [];
    order.items.forEach((it) => {
      if (it.kind === "product" && it.image) images.push(it.image);
      else if (it.kind === "reference" && it.image) images.push(it.image);
    });
    if (images.length === 0) {
      images.push("/images/studio/studio-worktable-flatlay.jpg");
    }

    saveReference({
      id: `ref-from-${order.id}`,
      title,
      slug,
      category: "Past work",
      images,
      imageAlt: `Customer commission #${order.order_code}`,
      description: `Custom commissioned piece handmade for ${order.customer_name}. Features bespoke personalisation and botanical finishes.`,
      price: order.total,
      priceIsStarting: false,
      occasionTags: ["birthday", "anniversary"],
      customisableFields: [
        { id: "f1", type: "text", label: "Custom name or message", required: false },
      ],
      leadDays: 3,
      isActive: false, // DRAFT reference, customer photos are not public
      isFeatured: false,
      isPastOrder: true,
      sortOrder: 99,
      defaultCost: [],
    });

    alert(`Created inactive draft reference "${title}". You can review and publish it under the References tab.`);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl text-brown">Orders</h1>
          <p className="text-[13px] text-muted">
            Manage incoming orders from Website, Instagram, WhatsApp and Walk-ins.
          </p>
        </div>
        <Button onClick={() => setIsNewOrderOpen(true)} className="rounded-full shadow-soft">
          <Plus className="h-4 w-4 mr-2" /> New Order
        </Button>
      </div>

      {/* Filter toolbar */}
      <div className="grid gap-3 rounded-2xl bg-ivory p-4 border border-brown/10 sm:grid-cols-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
          <Input
            placeholder="Search code, name, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-cream border-brown/15 text-[13px]"
          />
        </div>

        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-cream border-brown/15 text-[13px]"
        >
          <option value="all">All statuses</option>
          <option value="new">New</option>
          <option value="making">Being handmade</option>
          <option value="out_for_delivery">Out for delivery</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
        </Select>

        <Select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          className="bg-cream border-brown/15 text-[13px]"
        >
          <option value="all">All sources</option>
          <option value="Instagram">Instagram</option>
          <option value="WhatsApp">WhatsApp</option>
          <option value="Website">Website</option>
          <option value="Walk-in">Walk-in</option>
          <option value="Other">Other</option>
        </Select>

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
      </div>

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <div className="rounded-2xl bg-ivory p-12 text-center border border-brown/10">
          <p className="font-serif text-xl text-brown">No orders match your filter</p>
          <p className="mt-1 text-[13px] text-muted">Try resetting search or filters.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const isExpanded = expandedId === order.id;
            const waMsg = `Hi ${order.customer_name}! Regarding your Ivory order #${order.order_code}...`;
            const phoneDigits = order.customer_phone.replace(/\D/g, "");
            const waPhone = phoneDigits.length === 10 ? `91${phoneDigits}` : phoneDigits;

            return (
              <div
                key={order.id}
                className="rounded-2xl bg-ivory border border-brown/15 shadow-soft overflow-hidden transition"
              >
                {/* Order summary bar */}
                <div
                  onClick={() => setExpandedId(isExpanded ? null : order.id)}
                  className="cursor-pointer p-4 sm:p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between hover:bg-cream/40 transition"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-serif text-xl text-brown">#{order.order_code}</span>
                    {order.is_sample && (
                      <span className="rounded-full bg-cream px-2 py-0.5 text-[11px] font-medium text-muted border border-brown/15">
                        Sample
                      </span>
                    )}
                    <span className="rounded-full bg-beige/40 px-2.5 py-0.5 text-[11px] font-medium text-brown">
                      {order.source || "Website"}
                    </span>
                    <span className={`rounded-full px-2.5 py-0.5 text-[12px] font-medium ${statusColor[order.order_status] || "bg-beige/40 text-brown"}`}>
                      {order.order_status.replace(/_/g, " ")}
                    </span>
                    <span className="text-[12px] text-muted">
                      Paid: <span className="font-medium capitalize">{order.payment_status}</span> ({order.payment_method})
                    </span>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4">
                    <div className="text-right">
                      <p className="font-serif text-xl text-brown">{formatINR(order.total)}</p>
                      <p className="text-[12px] text-muted">
                        {order.delivery_date ? formatDate(order.delivery_date) : "No date"}
                      </p>
                    </div>
                    {isExpanded ? (
                      <ChevronUp className="h-5 w-5 text-muted" />
                    ) : (
                      <ChevronDown className="h-5 w-5 text-muted" />
                    )}
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="border-t border-brown/10 p-5 sm:p-6 bg-ivory/50 space-y-6">
                    {/* Customer & Address Details */}
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 text-[14px]">
                      <div>
                        <h4 className="font-serif text-lg text-brown">Customer</h4>
                        <p className="mt-1 font-medium">{order.customer_name}</p>
                        <p className="text-muted">{order.customer_phone}</p>
                        {order.customer_email && <p className="text-muted">{order.customer_email}</p>}
                        <div className="mt-3">
                          <Button asChild size="sm" variant="outline" className="text-sage-dark border-sage-dark">
                            <a href={waLink(waMsg, waPhone)} target="_blank" rel="noopener noreferrer">
                              <MessageCircle className="h-3.5 w-3.5 mr-1" /> Message on WhatsApp
                            </a>
                          </Button>
                        </div>
                      </div>

                      <div>
                        <h4 className="font-serif text-lg text-brown">Delivery Information</h4>
                        <p className="mt-1">{order.address_line}</p>
                        <p className="text-muted">{order.city} - {order.pincode}</p>
                        {order.landmark && <p className="text-muted text-[13px]">Landmark: {order.landmark}</p>}
                        <p className="mt-2 text-[13px] font-medium text-brown">
                          Date: {formatDate(order.delivery_date)}, {order.time_slot}
                        </p>
                        {order.gift_message && (
                          <p className="mt-2 text-[13px] italic text-ink bg-cream/70 p-2 rounded-lg">
                            Card note: “{order.gift_message}”
                          </p>
                        )}
                      </div>

                      <div>
                        <h4 className="font-serif text-lg text-brown">Update Status</h4>
                        <div className="mt-2 space-y-2">
                          <div>
                            <span className="text-[12px] text-muted">Order Status</span>
                            <Select
                              value={order.order_status}
                              onChange={(e) => updateOrderStatus(order.id, e.target.value as OrderStatus)}
                              className="bg-cream border-brown/15 text-[13px] mt-0.5"
                            >
                              <option value="new">New</option>
                              <option value="making">Being handmade</option>
                              <option value="out_for_delivery">Out for delivery</option>
                              <option value="delivered">Delivered</option>
                              <option value="cancelled">Cancelled</option>
                            </Select>
                          </div>

                          <div>
                            <span className="text-[12px] text-muted">Payment Status</span>
                            <Select
                              value={order.payment_status}
                              onChange={(e) => updatePaymentStatus(order.id, e.target.value as any)}
                              className="bg-cream border-brown/15 text-[13px] mt-0.5"
                            >
                              <option value="paid">Paid</option>
                              <option value="pending">Pending</option>
                              <option value="failed">Failed</option>
                              <option value="whatsapp">WhatsApp follow-up</option>
                            </Select>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Items List */}
                    <div>
                      <h4 className="font-serif text-lg text-brown mb-3">Items ({order.items.length})</h4>
                      <div className="space-y-2">
                        {order.items.map((it, idx) => {
                          const preview = it.kind === "product" || it.kind === "reference" ? it.image : it.previewUrl;
                          return (
                            <div key={it.key || idx} className="flex flex-wrap items-start justify-between gap-3 rounded-xl bg-ivory p-3.5 border border-brown/10">
                              <div className="flex min-w-0 flex-1 items-start gap-3">
                                {preview && (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img src={preview} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover bg-cream" />
                                )}
                                <div className="min-w-0 flex-1 space-y-0.5">
                                  <p className="font-medium text-brown">
                                    {it.name} <span className="text-muted">× {it.quantity}</span>
                                  </p>
                                  {it.kind === "product" && Object.keys(it.options || {}).length > 0 && (
                                    <p className="text-[12px] text-muted">
                                      {Object.entries(it.options).map(([k, v]) => `${k}: ${v}`).join(" · ")}
                                    </p>
                                  )}
                                  {it.kind === "frame" && (
                                    <p className="text-[12px] text-muted">
                                      {it.sizeLabel} · {it.orientation} · {it.styleName}
                                      {it.mat ? " · white mat" : ""}
                                      {it.engraving ? ` · Engraving: "${it.engraving}"` : ""}
                                      {it.effectiveDpi ? ` · ${it.effectiveDpi} DPI` : ""}
                                    </p>
                                  )}
                                  {it.kind === "gift" && (
                                    <p className="text-[12px] text-muted">
                                      {it.boxName} box ({it.boxColor}, ribbon {it.ribbonColor}, shred {it.fillerColor}) · {it.items.map((x) => x.name).join(", ")}
                                    </p>
                                  )}
                                  {it.kind === "reference" && it.fields && (
                                    <p className="text-[12px] text-muted">
                                      {Object.entries(it.fields).map(([k, v]) => `${k}: ${v}`).join(" · ")}
                                    </p>
                                  )}
                                  {"deliveryDate" in it && it.deliveryDate && (
                                    <p className="text-[12px] text-muted">Needed by {formatDate(it.deliveryDate)}</p>
                                  )}
                                  {"note" in it && it.note && <p className="text-[12px] text-muted italic">“{String(it.note)}”</p>}
                                </div>
                              </div>
                              <span className="font-medium text-brown shrink-0">
                                {formatINR(it.unitPrice * it.quantity)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Order Expenses & Profit Component */}
                    <OrderExpensesSection order={order} />

                    {/* Bottom Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-brown/10">
                      <div className="flex items-center gap-2">
                        {order.order_status === "delivered" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleAddToReferences(order)}
                            className="text-sage-dark border-sage-dark hover:bg-sage-50"
                          >
                            <Heart className="h-3.5 w-3.5 mr-1.5" /> Add to references (draft)
                          </Button>
                        )}
                      </div>

                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          if (confirm(`Are you sure you want to delete order #${order.order_code}?`)) {
                            deleteOrder(order.id);
                          }
                        }}
                        className="text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="h-3.5 w-3.5 mr-1" /> Delete Order
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* New Order Modal */}
      <NewOrderModal
        isOpen={isNewOrderOpen}
        onClose={() => setIsNewOrderOpen(false)}
        onCreated={(newOrder) => {
          saveOrder(newOrder);
          setExpandedId(newOrder.id);
        }}
      />
    </div>
  );
}
