"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  useDraggable,
  useDroppable,
  DragEndEvent,
  DragStartEvent,
} from "@dnd-kit/core";
import {
  Clock,
  AlertCircle,
  Calendar,
  MoreVertical,
  CheckCircle2,
  Package,
  ArrowRight,
  Eye,
  EyeOff,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatINR, formatDate, cn } from "@/lib/utils";
import type { Order, OrderStatus } from "@/types";

const COLUMNS: { id: OrderStatus; title: string; color: string; badgeColor: string }[] = [
  { id: "new", title: "Order received", color: "border-amber-300 bg-amber-50/40", badgeColor: "bg-amber-100 text-amber-900 border-amber-300" },
  { id: "making", title: "Making", color: "border-sage/40 bg-sage-soft/30", badgeColor: "bg-sage-soft text-sage border-sage/30" },
  { id: "out_for_delivery", title: "Out for delivery", color: "border-blue-200 bg-blue-50/40", badgeColor: "bg-blue-100 text-blue-900 border-blue-200" },
  { id: "delivered", title: "Delivered", color: "border-emerald-300 bg-emerald-50/30", badgeColor: "bg-emerald-100 text-emerald-900 border-emerald-300" },
];

function getLocalDateStr(date: Date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getItemThumbnail(order: Order): { thumbnail?: string; summary: string } {
  const items = order.items || [];
  if (items.length === 0) return { summary: "No items" };

  const first = items[0];
  let thumbnail: string | undefined;

  if (first.kind === "product" || first.kind === "reference") {
    thumbnail = first.image;
  } else if (first.kind === "frame") {
    thumbnail = first.previewUrl || first.originalUrl;
  } else if (first.kind === "gift") {
    thumbnail = first.previewUrl;
  }

  const moreCount = items.length - 1;
  const summary = moreCount > 0 ? `${first.name} +${moreCount} more` : first.name;
  return { thumbnail, summary };
}

interface BoardCardProps {
  order: Order;
  todayStr: string;
  queryString: string;
  onStatusChange: (order: Order, newStatus: OrderStatus) => void;
  isOverlay?: boolean;
}

function BoardCard({ order, todayStr, queryString, onStatusChange, isOverlay }: BoardCardProps) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: order.id,
    data: { order },
    disabled: isOverlay,
  });

  const isOverdue =
    order.delivery_date &&
    order.delivery_date < todayStr &&
    order.order_status !== "delivered" &&
    order.order_status !== "cancelled";
  const isToday = order.delivery_date === todayStr;

  const { thumbnail, summary } = getItemThumbnail(order);

  const style = transform
    ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
      }
    : undefined;

  const detailUrl = `/admin/orders/${order.order_code}${queryString ? `?${queryString}` : ""}`;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "group relative rounded-2xl bg-surface border border-border p-4 shadow-xs transition hover:border-sage hover:shadow-card cursor-grab active:cursor-grabbing",
        isDragging && "opacity-40",
        isOverlay && "rotate-2 shadow-lift border-sage z-50 cursor-grabbing bg-surface"
      )}
      {...attributes}
      {...listeners}
    >
      {/* Header: Code + Total */}
      <div className="flex items-center justify-between gap-2">
        <Link
          href={detailUrl}
          onClick={(e) => e.stopPropagation()}
          className="font-sans font-semibold text-text text-sm hover:text-sage transition lining-nums tabular-nums"
        >
          #{order.order_code}
        </Link>
        <span className="font-sans font-semibold text-text text-sm lining-nums tabular-nums">
          {formatINR(order.total)}
        </span>
      </div>

      {/* Customer Name */}
      <p className="mt-1 font-sans text-sm font-medium text-text truncate">
        {order.customer_name}
      </p>

      {/* Item Thumbnail + Summary */}
      <div className="mt-2.5 flex items-center gap-2.5 rounded-xl bg-ivory p-2 border border-border/60">
        {thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={thumbnail}
            alt=""
            className="h-10 w-10 shrink-0 rounded-lg object-cover border border-border"
          />
        ) : (
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-surface border border-border text-sage">
            <Package className="h-5 w-5" />
          </div>
        )}
        <p className="text-xs text-text-muted line-clamp-2 leading-relaxed">
          {summary}
        </p>
      </div>

      {/* Footer: Delivery Date + Payment Status */}
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/50 pt-2.5 text-xs">
        {/* Delivery Date */}
        <div
          className={cn(
            "flex items-center gap-1 font-medium",
            isOverdue
              ? "text-terracotta"
              : isToday
              ? "text-sage font-semibold"
              : "text-text-muted"
          )}
        >
          {isOverdue ? (
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <Calendar className="h-3.5 w-3.5 shrink-0" />
          )}
          <span className="truncate">
            {isOverdue ? "Overdue: " : isToday ? "Today: " : ""}
            {formatDate(order.delivery_date)}
          </span>
        </div>

        {/* Payment Badge */}
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-[11px] font-semibold border shrink-0",
            order.payment_status === "paid" && "bg-emerald-50 text-emerald-900 border-emerald-300",
            order.payment_status === "pending" && "bg-amber-50 text-amber-900 border-amber-300",
            order.payment_status === "partly_paid" && "bg-blue-50 text-blue-900 border-blue-200",
            (order.payment_status === "failed" || !order.payment_status) && "bg-rose-50 text-terracotta border-terracotta/30"
          )}
        >
          {order.payment_status === "paid"
            ? "Paid"
            : order.payment_status === "partly_paid"
            ? "Partly paid"
            : "Pending"}
        </span>
      </div>

      {/* Accessible move menu for keyboard or quick action */}
      <div className="mt-2 flex items-center justify-between pt-1">
        <Link
          href={detailUrl}
          onClick={(e) => e.stopPropagation()}
          className="text-[11px] text-sage hover:underline flex items-center gap-1"
        >
          View details →
        </Link>

        <div className="relative">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen(!menuOpen);
            }}
            className="rounded p-1 text-text-muted hover:text-text hover:bg-ivory"
            aria-label="Move status"
          >
            <MoreVertical className="h-3.5 w-3.5" />
          </button>

          {menuOpen && (
            <div
              className="absolute right-0 bottom-full mb-1 z-30 w-36 rounded-xl bg-surface border border-border p-1 shadow-lift text-xs"
              onClick={(e) => e.stopPropagation()}
            >
              <p className="px-2 py-1 text-[10px] uppercase font-semibold text-text-muted border-b border-border">
                Move to
              </p>
              {COLUMNS.map((col) => {
                if (col.id === order.order_status) return null;
                return (
                  <button
                    key={col.id}
                    onClick={() => {
                      onStatusChange(order, col.id);
                      setMenuOpen(false);
                    }}
                    className="w-full text-left px-2 py-1.5 rounded-lg text-text hover:bg-ivory transition"
                  >
                    {col.title}
                  </button>
                );
              })}
              {order.order_status !== "cancelled" && (
                <button
                  onClick={() => {
                    onStatusChange(order, "cancelled");
                    setMenuOpen(false);
                  }}
                  className="w-full text-left px-2 py-1.5 rounded-lg text-terracotta hover:bg-rose-50 transition"
                >
                  Cancelled
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Column({
  column,
  orders,
  todayStr,
  queryString,
  onStatusChange,
}: {
  column: { id: OrderStatus; title: string; color: string; badgeColor: string };
  orders: Order[];
  todayStr: string;
  queryString: string;
  onStatusChange: (order: Order, newStatus: OrderStatus) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
  });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex flex-col rounded-3xl bg-ivory/60 border border-border p-3.5 transition-colors min-h-[500px]",
        isOver && "bg-sage-soft/50 border-sage ring-2 ring-sage/30"
      )}
    >
      {/* Column Header */}
      <div className="flex items-center justify-between pb-3 px-1 border-b border-border/70 mb-3">
        <div className="flex items-center gap-2">
          <span className="font-serif text-lg font-medium text-text">
            {column.title}
          </span>
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-xs font-semibold border",
              column.badgeColor
            )}
          >
            {orders.length}
          </span>
        </div>
      </div>

      {/* Cards List */}
      <div className="space-y-3 flex-1 overflow-y-auto">
        {orders.length === 0 ? (
          <div className="grid h-36 place-items-center rounded-2xl border border-dashed border-border/80 text-center p-4">
            <p className="text-xs text-text-muted">No orders in this stage</p>
          </div>
        ) : (
          orders.map((order) => (
            <BoardCard
              key={order.id}
              order={order}
              todayStr={todayStr}
              queryString={queryString}
              onStatusChange={onStatusChange}
            />
          ))
        )}
      </div>
    </div>
  );
}

interface OrdersBoardViewProps {
  orders: Order[];
  queryString: string;
  onStatusChange: (order: Order, newStatus: OrderStatus) => void;
}

export function OrdersBoardView({ orders, queryString, onStatusChange }: OrdersBoardViewProps) {
  const [activeDragOrder, setActiveDragOrder] = useState<Order | null>(null);
  const [showCancelled, setShowCancelled] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    })
  );

  const todayStr = useMemo(() => getLocalDateStr(new Date()), []);

  // Filter and sort by delivery date soonest first inside each column
  const columnOrders = useMemo(() => {
    const map = new Map<OrderStatus, Order[]>();
    for (const col of COLUMNS) {
      map.set(col.id, []);
    }
    map.set("cancelled", []);

    for (const o of orders) {
      const col = map.get(o.order_status);
      if (col) {
        col.push(o);
      } else {
        // Fallback into new
        map.get("new")?.push(o);
      }
    }

    // Sort each column by delivery date soonest first
    for (const [key, list] of map.entries()) {
      list.sort((a, b) => {
        const da = a.delivery_date || "9999-12-31";
        const db = b.delivery_date || "9999-12-31";
        return da.localeCompare(db);
      });
    }

    return map;
  }, [orders]);

  const handleDragStart = (event: DragStartEvent) => {
    const order = event.active.data.current?.order as Order | undefined;
    if (order) setActiveDragOrder(order);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveDragOrder(null);
    if (!over) return;

    const targetColumn = over.id as OrderStatus;
    const order = active.data.current?.order as Order | undefined;
    if (order && order.order_status !== targetColumn) {
      onStatusChange(order, targetColumn);
    }
  };

  const cancelledCount = columnOrders.get("cancelled")?.length || 0;

  return (
    <div className="space-y-4">
      {/* Board Top Bar: toggle cancelled */}
      <div className="flex items-center justify-between">
        <p className="text-xs text-text-muted">
          Drag and drop cards between stages to update status. Cards in each column are sorted by delivery date.
        </p>

        {cancelledCount > 0 && (
          <button
            type="button"
            onClick={() => setShowCancelled(!showCancelled)}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-text hover:bg-ivory transition"
          >
            {showCancelled ? <EyeOff className="h-3.5 w-3.5 text-text-muted" /> : <Eye className="h-3.5 w-3.5 text-text-muted" />}
            <span>{showCancelled ? "Hide Cancelled" : `Show Cancelled (${cancelledCount})`}</span>
          </button>
        )}
      </div>

      <DndContext
        sensors={sensors}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div
          className={cn(
            "grid gap-4",
            showCancelled
              ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-5"
              : "grid-cols-1 md:grid-cols-2 lg:grid-cols-4"
          )}
        >
          {COLUMNS.map((column) => (
            <Column
              key={column.id}
              column={column}
              orders={columnOrders.get(column.id) || []}
              todayStr={todayStr}
              queryString={queryString}
              onStatusChange={onStatusChange}
            />
          ))}

          {showCancelled && (
            <Column
              column={{
                id: "cancelled",
                title: "Cancelled",
                color: "border-rose-200 bg-rose-50/30",
                badgeColor: "bg-rose-50 text-terracotta border-terracotta/30",
              }}
              orders={columnOrders.get("cancelled") || []}
              todayStr={todayStr}
              queryString={queryString}
              onStatusChange={onStatusChange}
            />
          )}
        </div>

        <DragOverlay>
          {activeDragOrder ? (
            <BoardCard
              order={activeDragOrder}
              todayStr={todayStr}
              queryString={queryString}
              onStatusChange={onStatusChange}
              isOverlay
            />
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
