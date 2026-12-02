"use client";
import { useCallback, useEffect, useState } from "react";
import { ChevronDown, Download, ExternalLink, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { WhatsAppIcon } from "@/components/layout/whatsapp-float";
import { adminFetch } from "./api";
import { orderStatusFlow, orderStatusLabels } from "@/lib/config";
import { waLink } from "@/lib/whatsapp";
import { cn, formatDate, formatINR } from "@/lib/utils";
import type { CartItem, Order, OrderStatus } from "@/types";

const statusColor: Record<string, string> = {
  new: "bg-amber-100 text-amber-900 border border-amber-300",
  making: "bg-sage-soft text-sage border border-sage/30",
  out_for_delivery: "bg-blue-50 text-blue-900 border border-blue-200",
  delivered: "bg-emerald-50 text-emerald-900 border border-emerald-300",
  cancelled: "bg-rose-50 text-terracotta border border-terracotta/30",
};

async function downloadOriginal(path: string, name: string) {
  try {
    const { url } = await adminFetch<{ url: string }>(`/api/admin/files?path=${encodeURIComponent(path)}&name=${encodeURIComponent(name)}`);
    window.open(url, "_blank", "noopener");
  } catch (e) {
    alert(e instanceof Error ? e.message : "Could not get the photo");
  }
}

function ItemDetail({ item, orderCode, n }: { item: CartItem; orderCode: string; n: number }) {
  const preview = item.kind === "product" || item.kind === "reference" ? item.image : item.previewUrl;
  return (
    <div className="flex gap-4 rounded-2xl bg-ivory border border-border p-4">
      {preview && (
        <a href={preview} target="_blank" rel="noopener noreferrer" className="shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="" className="h-28 w-28 rounded-xl object-cover border border-border" />
        </a>
      )}
      <div className="min-w-0 flex-1 text-[13px]">
        <p className="font-sans font-medium text-[16px] text-text">
          {item.name} <span className="text-text-muted">× {item.quantity}</span>
        </p>
        {item.kind === "product" && (
          <ul className="mt-1 space-y-0.5 text-text">
            {Object.entries(item.options).map(([k, v]) => (
              <li key={k}>
                {k}: {v}
              </li>
            ))}
            {item.note && <li>Note: “{item.note}”</li>}
            {item.deliveryDate && <li>Wanted by {formatDate(item.deliveryDate)}</li>}
          </ul>
        )}
        {item.kind === "frame" && (
          <ul className="mt-1 space-y-0.5 text-text">
            <li>
              {item.sizeLabel} · {item.orientation} · {item.styleName}
              {item.mat ? " · white mat" : ""}
            </li>
            {item.engraving && <li>Engraving: “{item.engraving}”</li>}
            <li>
              Crop (px): x {Math.round(item.crop.x)}, y {Math.round(item.crop.y)}, {Math.round(item.crop.width)}×{Math.round(item.crop.height)}, rotate {item.crop.rotation}°
            </li>
            <li className={item.effectiveDpi < 150 ? "text-terracotta font-medium" : ""}>Effective DPI: {item.effectiveDpi}</li>
            <li className="pt-2">
              {item.originalUrl ? (
                <Button size="sm" variant="outline" onClick={() => downloadOriginal(item.originalUrl!, `${orderCode}-${n}-${item.sizeLabel}.${item.originalUrl!.split(".").pop()}`)}>
                  <Download /> Original photo (full resolution)
                </Button>
              ) : (
                <span className="text-terracotta font-medium">No upload: ask the customer to send the photo on WhatsApp.</span>
              )}
            </li>
          </ul>
        )}
        {item.kind === "gift" && (
          <ul className="mt-1 space-y-0.5 text-text">
            <li>
              {item.boxName} box · {item.boxColor} · ribbon {item.ribbonColor} · shred {item.fillerColor}
            </li>
            <li>Items: {item.items.map((i) => i.name).join(", ")}</li>
            {item.note && <li className="font-script text-xl text-text">“{item.note}”</li>}
          </ul>
        )}
        {item.kind === "reference" && (
          <ul className="mt-1 space-y-0.5 text-text">
            {item.customValues &&
              Object.entries(item.customValues).map(([k, v]) => (
                <li key={k}>
                  {k}: {v}
                </li>
              ))}
            {item.notes && <li>Note: “{item.notes}”</li>}
            {item.deliveryDate && <li>Wanted by {formatDate(item.deliveryDate)}</li>}
          </ul>
        )}
      </div>
      <p className="shrink-0 text-[16px] font-semibold text-text tabular-nums">{formatINR(item.unitPrice * item.quantity)}</p>
    </div>
  );
}

export function OrdersPanel() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { rows } = await adminFetch<{ rows: Order[] }>(`/api/admin/orders${filter ? `?status=${filter}` : ""}`);
      setOrders(rows);
    } finally {
      setLoading(false);
    }
  }, [filter]);
  useEffect(() => {
    load();
  }, [load]);

  const setStatus = async (o: Order, order_status: OrderStatus) => {
    setSaving(o.id);
    try {
      await adminFetch("/api/admin/orders", { method: "PATCH", body: JSON.stringify({ id: o.id, order_status }) });
      setOrders((list) => list.map((x) => (x.id === o.id ? { ...x, order_status } : x)));
    } catch (e) {
      alert(e instanceof Error ? e.message : "Update failed");
    } finally {
      setSaving(null);
    }
  };

  const markPaid = async (o: Order) => {
    if (!confirm(`Mark #${o.order_code} as paid?`)) return;
    await adminFetch("/api/admin/orders", { method: "PATCH", body: JSON.stringify({ id: o.id, payment_status: "paid" }) });
    setOrders((list) => list.map((x) => (x.id === o.id ? { ...x, payment_status: "paid" } : x)));
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-3xl">Orders</h2>
        <div className="flex items-center gap-2">
          <Select value={filter} onChange={(e) => setFilter(e.target.value)} className="h-9 w-48 rounded-full text-[13px]" aria-label="Filter by status">
            <option value="">All statuses</option>
            {[...orderStatusFlow, "cancelled"].map((s) => (
              <option key={s} value={s}>
                {orderStatusLabels[s]}
              </option>
            ))}
          </Select>
          <Button size="icon" variant="ghost" onClick={load} aria-label="Refresh">
            <RefreshCw />
          </Button>
        </div>
      </div>
      {loading ? (
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-sage" />
      ) : orders.length === 0 ? (
        <p className="rounded-2xl bg-surface border border-border py-16 text-center text-text-muted">No orders yet.</p>
      ) : (
        <ul className="space-y-3">
          {orders.map((o) => {
            const isOpen = open === o.id;
            const idx = orderStatusFlow.indexOf(o.order_status as (typeof orderStatusFlow)[number]);
            return (
              <li key={o.id} className="overflow-hidden rounded-2xl bg-surface border border-border shadow-card">
                <button onClick={() => setOpen(isOpen ? null : o.id)} className="flex w-full flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4 text-left" aria-expanded={isOpen}>
                  <span className="font-sans font-semibold text-lg text-text tabular-nums">#{o.order_code}</span>
                  <span className="text-[14px] text-text font-medium">{o.customer_name}</span>
                  <span className="text-[13px] text-text-muted">
                    For {formatDate(o.delivery_date)} · {o.time_slot}
                  </span>
                  <span className={cn("rounded-full px-3 py-1 text-[13px]", statusColor[o.order_status])}>{orderStatusLabels[o.order_status]}</span>
                  <span className={cn("rounded-full px-3 py-1 text-[13px] border", o.payment_status === "paid" ? "bg-sage-soft text-sage border-sage/30 font-medium" : "bg-ivory text-text-muted border-border")}>
                    {o.payment_status === "whatsapp" ? "WhatsApp, unpaid" : o.payment_status}
                  </span>
                  <span className="ml-auto font-sans font-semibold text-text tabular-nums">{formatINR(Number(o.total))}</span>
                  <ChevronDown className={cn("h-4 w-4 transition text-text-muted", isOpen && "rotate-180")} />
                </button>
                {isOpen && (
                  <div className="border-t border-border bg-ivory px-5 py-5">
                    <div className="grid gap-6 lg:grid-cols-[1fr_1.6fr]">
                      <div className="space-y-4 text-[13px] text-text">
                        <div>
                          <p className="label mb-1 text-text-muted">Customer</p>
                          <p className="font-medium">{o.customer_name}</p>
                          <p>+91 {o.customer_phone}</p>
                          {o.customer_email && <p className="text-text-muted">{o.customer_email}</p>}
                        </div>
                        <div>
                          <p className="label mb-1 text-text-muted">Address</p>
                          <p className="font-medium">{o.address_line}</p>
                          {o.landmark && <p className="text-text-muted">Near {o.landmark}</p>}
                          <p className="text-text-muted">
                            {o.city} {o.pincode}
                          </p>
                        </div>
                        {o.gift_message && (
                          <div>
                            <p className="label mb-1 text-text-muted">Gift message</p>
                            <p className="font-script text-2xl text-text">“{o.gift_message}”</p>
                          </div>
                        )}
                        <div>
                          <p className="label mb-2 text-text-muted">Status</p>
                          <div className="flex flex-wrap gap-2">
                            {orderStatusFlow.map((s, i) => (
                              <button
                                key={s}
                                onClick={() => setStatus(o, s)}
                                disabled={saving === o.id}
                                className={cn("rounded-full border px-3 py-1.5 text-[13px] transition font-medium", o.order_status === s ? "border-sage bg-sage text-on-sage shadow-sm" : i < idx ? "border-sage/40 text-sage bg-surface" : "border-border bg-surface text-text hover:bg-ivory-deep")}
                              >
                                {orderStatusLabels[s]}
                              </button>
                            ))}
                            <button onClick={() => confirm("Cancel this order?") && setStatus(o, "cancelled")} className="rounded-full border border-terracotta/30 px-3 py-1.5 text-[13px] text-terracotta bg-surface hover:bg-rose-50 font-medium">
                              Cancel
                            </button>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2 pt-2">
                          <Button asChild size="sm" variant="outline">
                            <a href={waLink(`Hi ${o.customer_name.split(" ")[0]}, this is Ivory about your order #${o.order_code} ♡ `, `91${o.customer_phone}`)} target="_blank" rel="noopener noreferrer">
                              <WhatsAppIcon className="h-4 w-4" /> Message customer
                            </a>
                          </Button>
                          {o.payment_status !== "paid" && (
                            <Button size="sm" variant="soft" onClick={() => markPaid(o)}>
                              Mark paid
                            </Button>
                          )}
                          {o.razorpay_payment_id && (
                            <Button asChild size="sm" variant="ghost">
                              <a href={`https://dashboard.razorpay.com/app/payments/${o.razorpay_payment_id}`} target="_blank" rel="noopener noreferrer">
                                Razorpay <ExternalLink />
                              </a>
                            </Button>
                          )}
                        </div>
                        <p className="text-[13px] text-text-muted">Placed {new Date(o.created_at).toLocaleString("en-IN")}</p>
                      </div>
                      <div className="space-y-3">
                        {o.items.map((it, n) => (
                          <ItemDetail key={n} item={it} orderCode={o.order_code} n={n + 1} />
                        ))}
                        <div className="flex justify-end gap-6 pt-2 text-[14px] text-text">
                          <span className="text-text-muted">Subtotal <strong className="font-sans font-semibold text-text tabular-nums">{formatINR(Number(o.subtotal))}</strong></span>
                          <span className="text-text-muted">Delivery <strong className="font-sans font-semibold text-text tabular-nums">{formatINR(Number(o.delivery_fee))}</strong></span>
                          <span>Total <strong className="font-sans font-semibold text-text tabular-nums text-[16px]">{formatINR(Number(o.total))}</strong></span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
