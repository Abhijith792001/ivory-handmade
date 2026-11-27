"use client";

import { useState, useMemo, useRef } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Candy,
  Check,
  Droplet,
  Flame,
  Flower2,
  Frame,
  Gem,
  KeyRound,
  Mail,
  PawPrint,
  Plus,
  ShoppingBag,
  Sparkles,
  SprayCan,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Price } from "@/components/ui/price";
import {
  BOX_COLORS,
  FILLER_COLORS,
  RIBBON_COLORS,
  hexOf,
  slotsUsed,
  useBuilder,
  type BuilderStep,
} from "@/store/builder";
import { useCart } from "@/store/cart";
import { giftPrice } from "@/lib/pricing";
import { formatINR, uid } from "@/lib/utils";
import type { BuilderBox, BuilderItem, BuilderItemCategory } from "@/types";

const STEPS = ["Choose box", "Add items", "Personalise", "Summary"] as const;

export const categoryIcons: Record<
  BuilderItemCategory,
  React.ComponentType<{ className?: string }>
> = {
  Chocolates: Candy,
  Jewellery: Gem,
  Candles: Flame,
  Flowers: Flower2,
  Perfume: SprayCan,
  Keychains: KeyRound,
  "Mini frames": Frame,
  Cards: Mail,
  Teddy: PawPrint,
  Skincare: Droplet,
};

const BOX_PHOTOS: Record<string, string> = {
  "box-small": "/images/gift-builder/box-small.png",
  "box-medium": "/images/gift-builder/box-medium.png",
  "box-large": "/images/gift-builder/box-large.png",
};

export function GiftBuilder({
  boxes,
  items,
  noteCardPrice,
}: {
  boxes: BuilderBox[];
  items: BuilderItem[];
  noteCardPrice: number;
}) {
  const b = useBuilder();
  const addToCart = useCart((s) => s.add);

  const [filter, setFilter] = useState<BuilderItemCategory | "All">("All");
  const [shake, setShake] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  const used = slotsUsed(b.placed);
  const capacity = b.box?.capacity ?? 0;
  const remaining = capacity - used;
  const hasNote = b.note.trim().length > 0;
  const total = b.box
    ? giftPrice(
        b.box,
        b.placed.map((p) => p.item),
        hasNote,
        noteCardPrice
      )
    : 0;

  const categories = useMemo(
    () =>
      ["All", ...Array.from(new Set(items.map((i) => i.category)))] as (
        | BuilderItemCategory
        | "All"
      )[],
    [items]
  );

  const visibleItems =
    filter === "All" ? items : items.filter((i) => i.category === filter);

  const canGo = (stepIndex: number) => {
    if (stepIndex === 0) return true;
    if (!b.box) return false;
    if (stepIndex === 1) return true;
    return b.placed.length > 0;
  };

  const go = (stepIndex: number) => {
    if (canGo(stepIndex)) b.setStep(stepIndex as BuilderStep);
  };

  const tryAdd = (item: BuilderItem) => {
    if (!b.addItem(item)) {
      setShake(item.id);
      setTimeout(() => setShake(null), 500);
    }
  };

  // Generate 2D Offscreen Canvas Preview Image (< 150 KB)
  const generateCanvasPreview = async (): Promise<string | undefined> => {
    if (typeof window === "undefined" || !b.box) return undefined;

    return new Promise((resolve) => {
      try {
        const canvas = document.createElement("canvas");
        const S = 600;
        canvas.width = S;
        canvas.height = S;
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(undefined);

        // Draw Box Background
        const boxImg = new Image();
        boxImg.crossOrigin = "anonymous";
        boxImg.onload = () => {
          ctx.drawImage(boxImg, 0, 0, S, S);

          // Draw Filler Tint
          ctx.fillStyle = hexOf(FILLER_COLORS, b.fillerColor);
          ctx.globalAlpha = 0.22;
          ctx.fillRect(40, 40, S - 80, S - 80);
          ctx.globalAlpha = 1.0;

          // Draw Ribbon Tint
          ctx.save();
          ctx.translate(S - 90, 40);
          ctx.rotate((45 * Math.PI) / 180);
          ctx.fillStyle = hexOf(RIBBON_COLORS, b.ribbonColor);
          ctx.fillRect(-120, -15, 240, 30);
          ctx.restore();

          // Draw Placed Items
          const placedItems = b.placed;
          if (placedItems.length === 0) {
            return resolve(canvas.toDataURL("image/webp", 0.85));
          }

          let loadedCount = 0;
          const cols = 3;
          const rows = Math.ceil(placedItems.length / cols);
          const cellW = (S - 140) / cols;
          const cellH = (S - 140) / Math.max(2, rows);

          placedItems.forEach((p, idx) => {
            const itemImg = new Image();
            itemImg.crossOrigin = "anonymous";
            itemImg.onload = () => {
              const col = idx % cols;
              const row = Math.floor(idx / cols);
              const x = 70 + col * cellW + 10;
              const y = 70 + row * cellH + 10;
              const w = cellW - 20;
              const h = cellH - 20;
              ctx.drawImage(itemImg, x, y, w, h);

              loadedCount++;
              if (loadedCount === placedItems.length) {
                // If note card text is present, overlay it on the bottom
                if (b.note.trim()) {
                  ctx.fillStyle = "#FAF7F2";
                  ctx.fillRect(60, S - 120, S - 120, 70);
                  ctx.strokeStyle = "#E8DCCB";
                  ctx.strokeRect(60, S - 120, S - 120, 70);

                  ctx.fillStyle = "#3B2416";
                  ctx.font = "italic 16px Georgia, serif";
                  ctx.textAlign = "center";
                  ctx.fillText(`"${b.note.slice(0, 40)}..."`, S / 2, S - 80);
                }

                resolve(canvas.toDataURL("image/webp", 0.85));
              }
            };
            itemImg.onerror = () => {
              loadedCount++;
              if (loadedCount === placedItems.length) {
                resolve(canvas.toDataURL("image/webp", 0.85));
              }
            };
            itemImg.src =
              p.item.image_url || "/images/gift-builder/item-candle-bubble.png";
          });
        };
        boxImg.onerror = () => resolve(undefined);
        boxImg.src = "/images/gift-builder/box-open-top.png";
      } catch (err) {
        console.error("Canvas export failed", err);
        resolve(undefined);
      }
    });
  };

  const handleAddToCart = async () => {
    if (!b.box || b.placed.length === 0) return;
    setAdding(true);
    try {
      const previewUrl = await generateCanvasPreview();

      addToCart({
        kind: "gift",
        key: uid("gift-"),
        name: `Curated ${b.box.name} Gift Box`,
        quantity: 1,
        unitPrice: total,
        boxId: b.box.id,
        boxName: b.box.name,
        boxColor: b.boxColor,
        items: b.placed.map((p) => ({
          id: p.item.id,
          name: p.item.name,
          price: p.item.price,
        })),
        ribbonColor: b.ribbonColor,
        fillerColor: b.fillerColor,
        note: b.note.trim() || undefined,
        previewUrl,
      });

      setAdded(true);
      setTimeout(() => setAdded(false), 3000);
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="container pb-20">
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Step Navigation Bar */}
        <nav
          aria-label="Gift builder progression"
          className="card-soft flex items-center justify-between p-3 sm:p-4"
        >
          <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto scrollbar-none">
            {STEPS.map((label, idx) => {
              const active = b.step === idx;
              const completed = b.step > idx;
              const reachable = canGo(idx);

              return (
                <button
                  key={label}
                  type="button"
                  disabled={!reachable}
                  onClick={() => go(idx)}
                  className={`flex items-center gap-2 rounded-full px-3.5 py-1.5 font-sans text-xs sm:text-[13px] font-medium transition ${
                    active
                      ? "bg-sage text-on-sage shadow-xs"
                      : completed
                      ? "bg-surface border border-border text-text hover:bg-ivory"
                      : "text-text-muted opacity-50"
                  }`}
                  aria-current={active ? "step" : undefined}
                >
                  <span
                    className={`grid h-5 w-5 place-items-center rounded-full text-[11px] font-semibold ${
                      active
                        ? "bg-surface text-sage"
                        : completed
                        ? "bg-sage text-on-sage"
                        : "bg-ivory border border-border text-text-muted"
                    }`}
                  >
                    {completed ? <Check className="h-3 w-3" /> : idx + 1}
                  </span>
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {/* Running Subtotal */}
          <div className="text-right shrink-0">
            <span className="eyebrow hidden sm:inline mr-1.5">
              Total:
            </span>
            <Price value={total} size="md" />
          </div>
        </nav>

        {/* Builder Workspace: Left Controls / Right Live 2D Box Preview */}
        <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:items-start">
          {/* ── Left Column: Active Step Controls ──────────────────── */}
          <div className="space-y-6">
            {/* STEP 0: Choose Box */}
            {b.step === 0 && (
              <section aria-labelledby="choose-box-heading" className="space-y-5">
                <div>
                  <h2 id="choose-box-heading" className="font-serif text-3xl text-text">
                    Step 1: Choose Your Box Size
                  </h2>
                  <p className="mt-1 text-[15px] text-text-muted">
                    Pick a box size based on how many handmade gifts and treats you want inside.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  {boxes.map((box) => {
                    const isSelected = b.box?.id === box.id;
                    const photo =
                      BOX_PHOTOS[box.id] || "/images/gift-builder/box-medium.png";

                    return (
                      <button
                        key={box.id}
                        type="button"
                        onClick={() => b.chooseBox(box)}
                        className={`group flex flex-col items-center rounded-2xl bg-surface border p-5 text-center transition-all ${
                          isSelected
                            ? "border-sage ring-2 ring-sage shadow-card bg-sage-soft/30"
                            : "border-border shadow-card hover:border-sage hover:shadow-lift"
                        }`}
                        aria-pressed={isSelected}
                      >
                        <div className="relative aspect-square w-full max-w-[170px] overflow-hidden rounded-xl bg-ivory">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={photo}
                            alt={`${box.name} box`}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          {isSelected && (
                            <span className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-sage text-on-sage shadow-xs">
                              <Check className="h-3.5 w-3.5" />
                            </span>
                          )}
                        </div>

                        <h3 className="mt-4 font-sans font-medium text-[17px] text-text">
                          {box.name} Box
                        </h3>
                        <p className="mt-1 font-sans text-[13px] text-text-muted">
                          Holds up to {box.capacity} slots
                        </p>
                        <div className="mt-2.5">
                          <Price value={box.price} size="sm" />
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex justify-end pt-4">
                  <Button
                    size="lg"
                    disabled={!b.box}
                    onClick={() => b.setStep(1)}
                    className="gap-2"
                  >
                    <span>Next: Add Items</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </section>
            )}

            {/* STEP 1: Add Items */}
            {b.step === 1 && (
              <section aria-labelledby="add-items-heading" className="space-y-6">
                <div>
                  <h2 id="add-items-heading" className="font-serif text-3xl text-text">
                    Step 2: Fill Your {b.box?.name} Box
                  </h2>
                  <p className="mt-1 text-[15px] text-text-muted">
                    Tap any item to drop it into the box. Items require 1 to 3 slots.
                  </p>
                </div>

                {/* Capacity Progress Bar */}
                <div className="card-soft p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-sans font-medium text-text">
                      Box Space: <span className="[font-variant-numeric:lining-nums_tabular-nums]">{used} of {capacity}</span> slots used
                    </span>
                    <span
                      className={`font-sans text-[13px] font-semibold ${
                        remaining === 0
                          ? "text-sage"
                          : remaining <= 2
                          ? "text-terracotta"
                          : "text-text-muted"
                      }`}
                    >
                      {remaining === 0 ? "Box is full!" : `${remaining} slot(s) remaining`}
                    </span>
                  </div>

                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-ivory-deep">
                    <div
                      className="h-full transition-all duration-300 rounded-full bg-sage"
                      style={{
                        width: `${Math.min(100, (used / (capacity || 1)) * 100)}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Category Filter Chips */}
                <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setFilter(cat)}
                      className={`rounded-full px-3.5 py-1.5 font-sans text-[13px] font-medium shrink-0 transition ${
                        filter === cat
                          ? "bg-sage text-on-sage shadow-xs"
                          : "bg-surface border border-border text-text hover:bg-ivory"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {/* Items Grid: white cards on an ivory section band */}
                <div className="rounded-3xl bg-ivory border border-border p-4 sm:p-5">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {visibleItems.map((item) => {
                      const fits = item.slots_used <= remaining;
                      const countInBox = b.placed.filter((p) => p.item.id === item.id).length;
                      const inStock = countInBox < item.stock;
                      const canAdd = fits && inStock;
                      const isShaking = shake === item.id;

                      return (
                        <div
                          key={item.id}
                          className={`group flex flex-col justify-between rounded-2xl bg-surface border border-border p-3.5 shadow-card transition-all ${
                            !canAdd ? "opacity-55 grayscale-[20%]" : "hover:border-sage hover:shadow-lift"
                          } ${isShaking ? "animate-shake" : ""}`}
                        >
                          <div>
                            <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-ivory border border-border/60 flex items-center justify-center p-2">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={
                                  item.image_url ||
                                  "/images/gift-builder/item-candle-bubble.png"
                                }
                                alt={item.name}
                                className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                              />
                              {/* "1 slot" badge Jost 13px on ivory with --text-muted */}
                              <span className="absolute left-1.5 top-1.5 rounded-full bg-ivory border border-border px-2.5 py-0.5 font-sans text-[13px] font-normal text-text-muted">
                                {item.slots_used} {item.slots_used === 1 ? "slot" : "slots"}
                              </span>
                              {/* quantity badge sage with white text */}
                              {countInBox > 0 && (
                                <span className="absolute right-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full bg-sage font-sans text-[11px] font-semibold text-on-sage shadow-xs">
                                  {countInBox}
                                </span>
                              )}
                            </div>

                            {/* Item name Jost 500 16px */}
                            <h3 className="mt-2.5 font-sans font-medium text-[16px] text-text line-clamp-1 leading-snug">
                              {item.name}
                            </h3>
                            {/* Price Jost 600 16px dark */}
                            <div className="mt-1">
                              <Price value={item.price} size="sm" />
                            </div>
                          </div>

                          {/* + ADD button outline sage with sage text (hover: filled sage, white text) */}
                          <button
                            type="button"
                            disabled={!canAdd}
                            onClick={() => tryAdd(item)}
                            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full border border-sage bg-surface py-2 font-sans text-[13px] font-medium uppercase tracking-[0.08em] text-sage transition hover:bg-sage hover:text-on-sage disabled:pointer-events-none disabled:opacity-40"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>{canAdd ? "Add" : !fits ? "No Space" : "Max"}</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-border">
                  <Button variant="ghost" onClick={() => b.setStep(0)}>
                    <ArrowLeft className="h-4 w-4 mr-1" /> Change Box
                  </Button>
                  <Button
                    size="lg"
                    disabled={b.placed.length === 0}
                    onClick={() => b.setStep(2)}
                    className="gap-2"
                  >
                    <span>Next: Personalise</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </section>
            )}

            {/* STEP 2: Personalise (Colours & Note) */}
            {b.step === 2 && (
              <section aria-labelledby="personalise-heading" className="space-y-6">
                <div>
                  <h2 id="personalise-heading" className="font-serif text-3xl text-text">
                    Step 3: Personalise Details
                  </h2>
                  <p className="mt-1 text-[15px] text-text-muted">
                    Choose silk ribbon shades, tissue padding and write an optional heartfelt note.
                  </p>
                </div>

                {/* Swatches: Ribbon Color */}
                <div className="card-soft p-5 space-y-3">
                  <span className="font-sans text-[15px] font-medium text-text">
                    Ribbon Colour: <span className="text-sage font-semibold">{b.ribbonColor}</span>
                  </span>
                  <div className="flex flex-wrap gap-2.5">
                    {RIBBON_COLORS.map((rib) => (
                      <button
                        key={rib.name}
                        type="button"
                        onClick={() => b.setRibbonColor(rib.name)}
                        className={`group flex items-center gap-2 rounded-full border px-3 py-1.5 font-sans text-[13px] font-medium transition ${
                          b.ribbonColor === rib.name
                            ? "border-sage bg-sage text-on-sage shadow-xs"
                            : "border-border bg-surface text-text hover:bg-ivory"
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-black/15"
                          style={{ backgroundColor: rib.hex }}
                        />
                        <span>{rib.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Swatches: Filler / Tissue Shred */}
                <div className="card-soft p-5 space-y-3">
                  <span className="font-sans text-[15px] font-medium text-text">
                    Tissue &amp; Shred Padding: <span className="text-sage font-semibold">{b.fillerColor}</span>
                  </span>
                  <div className="flex flex-wrap gap-2.5">
                    {FILLER_COLORS.map((fil) => (
                      <button
                        key={fil.name}
                        type="button"
                        onClick={() => b.setFillerColor(fil.name)}
                        className={`group flex items-center gap-2 rounded-full border px-3 py-1.5 font-sans text-[13px] font-medium transition ${
                          b.fillerColor === fil.name
                            ? "border-sage bg-sage text-on-sage shadow-xs"
                            : "border-border bg-surface text-text hover:bg-ivory"
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-black/15"
                          style={{ backgroundColor: fil.hex }}
                        />
                        <span>{fil.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Handwritten Note Card */}
                <div className="card-soft p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-sans text-[15px] font-medium text-text">
                      Handwritten Gift Note
                    </span>
                    <span className="eyebrow">
                      {noteCardPrice > 0 ? `+${formatINR(noteCardPrice)}` : "Free"}
                    </span>
                  </div>

                  <Textarea
                    rows={3}
                    maxLength={140}
                    placeholder="Write your personal message here (e.g. Happy Birthday Maya! Wishing you endless warmth and joy...)"
                    value={b.note}
                    onChange={(e) => b.setNote(e.target.value)}
                  />
                  <div className="text-right font-sans text-[13px] text-text-muted [font-variant-numeric:lining-nums_tabular-nums]">
                    {b.note.length} / 140 characters
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-border">
                  <Button variant="ghost" onClick={() => b.setStep(1)}>
                    <ArrowLeft className="h-4 w-4 mr-1" /> Items
                  </Button>
                  <Button size="lg" onClick={() => b.setStep(3)} className="gap-2">
                    <span>Next: Summary</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </section>
            )}

            {/* STEP 3: Summary */}
            {b.step === 3 && (
              <section aria-labelledby="summary-heading" className="space-y-6">
                <div>
                  <h2 id="summary-heading" className="font-serif text-3xl text-text">
                    Step 4: Review Your Custom Gift
                  </h2>
                  <p className="mt-1 text-[15px] text-text-muted">
                    Your bespoke box is assembled and ready to be packed in our studio.
                  </p>
                </div>

                <div className="card-soft p-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-border pb-3">
                    <span className="font-sans font-semibold text-[17px] text-text">
                      {b.box?.name} Gift Box ({b.placed.length} items)
                    </span>
                    <Price value={total} size="lg" />
                  </div>

                  <div className="space-y-2 text-[15px] text-text">
                    <p>
                      <span className="text-text-muted font-normal">Ribbon:</span> {b.ribbonColor} ·{" "}
                      <span className="text-text-muted font-normal">Filler:</span> {b.fillerColor}
                    </p>
                    {b.note && (
                      <p className="italic bg-ivory p-3.5 rounded-xl border border-border font-serif text-[16px] text-text">
                        &quot;{b.note}&quot;
                      </p>
                    )}
                  </div>

                  {/* Chosen item line items */}
                  <div className="divide-y divide-border pt-2">
                    {b.placed.map((p) => (
                      <div
                        key={p.uid}
                        className="flex items-center justify-between py-2 text-[14px]"
                      >
                        <span className="font-medium text-text">
                          {p.item.name} ({p.item.slots_used} slot)
                        </span>
                        <Price value={p.item.price} size="xs" />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-border">
                  <Button
                    variant="ghost"
                    onClick={() => b.setStep(2)}
                    className="sm:w-auto"
                  >
                    <ArrowLeft className="h-4 w-4 mr-1" /> Back to Edit
                  </Button>

                  <Button
                    size="lg"
                    disabled={adding || b.placed.length === 0}
                    onClick={handleAddToCart}
                    className="flex-1 gap-2 text-[15px]"
                  >
                    <ShoppingBag className="h-5 w-5" />
                    <span>
                      {added ? "Added to Bag! ✓" : `Add to Bag · ${formatINR(total)}`}
                    </span>
                  </Button>

                  {added && (
                    <Button asChild size="lg" variant="outline">
                      <Link href="/cart">View Bag</Link>
                    </Button>
                  )}
                </div>
              </section>
            )}
          </div>

          {/* ── Right Column: Live 2D Open Box Interactive Preview ────── */}
          <aside
            aria-label="Live 2D Gift Box Preview"
            className="card-soft sticky top-24 p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <span className="eyebrow">
                Live Box Preview
              </span>
              <span className="font-sans text-[13px] text-text-muted [font-variant-numeric:lining-nums_tabular-nums]">
                {b.box?.name || "Box"} · {used}/{capacity} Slots
              </span>
            </div>

            {/* Open Box Container */}
            <div className="relative aspect-square w-full overflow-hidden rounded-3xl bg-ivory p-4 sm:p-6 shadow-inner border border-border">
              {/* Box Top-View Background */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/gift-builder/box-open-top.png"
                alt="Open Gift Box Background"
                className="absolute inset-0 h-full w-full object-cover"
              />

              {/* Dynamic Filler / Shred Color Tint Overlay */}
              <div
                className="absolute inset-6 rounded-2xl transition-colors duration-500 pointer-events-none opacity-20"
                style={{ backgroundColor: hexOf(FILLER_COLORS, b.fillerColor) }}
              />

              {/* Dynamic Ribbon Tint Overlay (diagonal banner across corner) */}
              <div
                className="absolute -right-16 top-6 h-8 w-48 rotate-45 transition-colors duration-500 shadow-sm pointer-events-none flex items-center justify-center"
                style={{ backgroundColor: hexOf(RIBBON_COLORS, b.ribbonColor) }}
              >
                <span className="text-[10px] uppercase font-bold tracking-widest text-on-sage">
                  Ivory
                </span>
              </div>

              {/* Items Placed Inside the Box */}
              <div className="relative z-10 grid h-full w-full grid-cols-3 sm:grid-cols-4 gap-2.5 p-4 items-center justify-center overflow-hidden">
                <AnimatePresence>
                  {b.placed.map((p) => (
                    <motion.div
                      key={p.uid}
                      initial={{ scale: 0, opacity: 0, y: -20 }}
                      animate={{ scale: 1, opacity: 1, y: 0 }}
                      exit={{ scale: 0, opacity: 0 }}
                      transition={{ type: "spring", stiffness: 380, damping: 25 }}
                      className={`relative aspect-square rounded-2xl bg-surface/80 p-1.5 shadow-sm backdrop-blur-[2px] border border-border group flex items-center justify-center ${
                        p.item.slots_used > 1 ? "col-span-2 aspect-[2/1]" : ""
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={
                          p.item.image_url ||
                          "/images/gift-builder/item-candle-bubble.png"
                        }
                        alt={p.item.name}
                        className="h-full w-full object-contain filter drop-shadow-md"
                      />

                      {/* Remove Button on hover */}
                      <button
                        type="button"
                        onClick={() => b.removeItem(p.uid)}
                        className="absolute -top-1.5 -right-1.5 grid h-5 w-5 place-items-center rounded-full bg-terracotta text-white opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
                        aria-label={`Remove ${p.item.name}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </motion.div>
                  ))}
                </AnimatePresence>

                {b.placed.length === 0 && (
                  <div className="col-span-full flex flex-col items-center justify-center text-center p-6 text-text-muted">
                    <Sparkles className="h-6 w-6 text-sage/50 mb-2" />
                    <p className="font-serif text-lg text-text">Your box is open</p>
                    <p className="text-[13px] text-text-muted">
                      Add handcrafted items to see them placed inside.
                    </p>
                  </div>
                )}
              </div>

              {/* Note card live preview overlay if note text exists */}
              {b.note.trim() && (
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  className="absolute bottom-4 left-4 right-4 z-20 rounded-xl bg-surface/95 p-3.5 shadow-card border border-border backdrop-blur-sm text-center"
                >
                  <p className="eyebrow text-sage font-semibold">
                    Handwritten Card
                  </p>
                  <p className="font-script text-xl text-text mt-0.5 leading-snug line-clamp-2">
                    &quot;{b.note}&quot;
                  </p>
                </motion.div>
              )}
            </div>

            {/* Quick Helper below preview */}
            <div className="text-[13px] text-text-muted flex items-center justify-between">
              <span>Hover over any item inside to remove it</span>
              <button
                type="button"
                onClick={() => b.reset()}
                className="text-text-muted hover:text-text underline"
              >
                Reset box
              </button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
