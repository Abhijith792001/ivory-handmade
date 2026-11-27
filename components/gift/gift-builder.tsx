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
  RotateCcw,
  ShoppingBag,
  Sparkles,
  SprayCan,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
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
        const boxImg = new window.Image();
        boxImg.crossOrigin = "anonymous";
        boxImg.src = "/images/gift-builder/box-open-top.png";

        boxImg.onload = () => {
          ctx.drawImage(boxImg, 0, 0, S, S);

          // Filler Color Tint Overlay
          const fillerHex = hexOf(FILLER_COLORS, b.fillerColor);
          ctx.fillStyle = fillerHex;
          ctx.globalAlpha = 0.18;
          ctx.beginPath();
          ctx.roundRect(50, 50, S - 100, S - 100, 20);
          ctx.fill();
          ctx.globalAlpha = 1.0;

          // Draw ribbon diagonal stripe across corner
          const ribbonHex = hexOf(RIBBON_COLORS, b.ribbonColor);
          ctx.save();
          ctx.fillStyle = ribbonHex;
          ctx.globalAlpha = 0.85;
          ctx.translate(S - 90, 90);
          ctx.rotate((45 * Math.PI) / 180);
          ctx.fillRect(-160, -22, 320, 44);
          ctx.restore();

          // Draw Note Card if exists
          if (b.note.trim()) {
            ctx.save();
            ctx.fillStyle = "#FDFBF7";
            ctx.shadowColor = "rgba(74, 46, 27, 0.25)";
            ctx.shadowBlur = 12;
            ctx.shadowOffsetY = 6;
            ctx.roundRect(140, S - 180, S - 280, 100, 10);
            ctx.fill();
            ctx.shadowColor = "transparent";

            ctx.fillStyle = "#6B3A1E";
            ctx.font = "italic 20px Georgia, serif";
            ctx.textAlign = "center";
            ctx.fillText(
              `"${b.note.length > 36 ? b.note.slice(0, 36) + "..." : b.note}"`,
              S / 2,
              S - 125
            );
            ctx.restore();
          }

          const dataUrl = canvas.toDataURL("image/webp", 0.82);
          resolve(dataUrl);
        };

        boxImg.onerror = () => resolve(undefined);
      } catch {
        resolve(undefined);
      }
    });
  };

  const handleAddToCart = async () => {
    if (!b.box) return;
    setAdding(true);
    try {
      const previewUrl = await generateCanvasPreview();

      addToCart({
        kind: "gift",
        key: `gift-${uid()}`,
        name: `Build-your-own Gift · ${b.box.name}`,
        quantity: 1,
        unitPrice: total,
        boxId: b.box.id,
        boxName: b.box.name,
        items: b.placed.map((p) => ({
          id: p.item.id,
          name: p.item.name,
          price: p.item.price,
        })),
        boxColor: b.boxColor,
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
    <div className="py-8 sm:py-12">
      <div className="container max-w-7xl">
        {/* Step Navigation Bar */}
        <nav
          className="mb-8 flex items-center justify-between border-b border-brown/15 pb-4"
          aria-label="Gift Builder Steps"
        >
          <div className="flex items-center gap-2 sm:gap-4 overflow-x-auto scrollbar-none">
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
                  className={`flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs sm:text-sm font-medium transition ${
                    active
                      ? "bg-sage-dark text-ivory shadow-soft"
                      : completed
                      ? "bg-cream text-brown hover:bg-beige/60"
                      : "text-muted opacity-60"
                  }`}
                  aria-current={active ? "step" : undefined}
                >
                  <span
                    className={`grid h-5 w-5 place-items-center rounded-full text-[11px] ${
                      active
                        ? "bg-ivory text-sage-dark"
                        : completed
                        ? "bg-sage-dark text-ivory"
                        : "bg-brown/10 text-muted"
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
            <span className="text-[11px] uppercase tracking-wider text-muted hidden sm:inline">
              Gift Total:{" "}
            </span>
            <span className="font-serif text-xl font-medium text-brown">
              {formatINR(total)}
            </span>
          </div>
        </nav>

        {/* Builder Workspace: Left Controls / Right Live 2D Box Preview */}
        <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:items-start">
          {/* ── Left Column: Active Step Controls ──────────────────── */}
          <div className="space-y-6">
            {/* STEP 0: Choose Box */}
            {b.step === 0 && (
              <section aria-labelledby="choose-box-heading" className="space-y-5">
                <div>
                  <h1 id="choose-box-heading" className="font-serif text-3xl text-brown">
                    Step 1: Choose Your Box Size
                  </h1>
                  <p className="mt-1 text-sm text-muted">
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
                        className={`card-soft group flex flex-col items-center p-5 text-center transition-all ${
                          isSelected
                            ? "ring-2 ring-sage-dark shadow-soft scale-[1.02]"
                            : "hover:border-sage-dark/40"
                        }`}
                        aria-pressed={isSelected}
                      >
                        <div className="relative aspect-square w-full max-w-[180px] overflow-hidden rounded-2xl bg-cream">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={photo}
                            alt={`${box.name} box`}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                          {isSelected && (
                            <span className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-sage-dark text-ivory">
                              <Check className="h-3.5 w-3.5" />
                            </span>
                          )}
                        </div>

                        <h3 className="mt-4 font-serif text-xl font-medium text-brown">
                          {box.name} Box
                        </h3>
                        <p className="mt-1 text-xs text-muted">Holds up to {box.capacity} slots</p>
                        <p className="mt-3 font-serif text-lg font-medium text-sage-dark">
                          {formatINR(box.price)}
                        </p>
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
                  <h1 id="add-items-heading" className="font-serif text-3xl text-brown">
                    Step 2: Fill Your {b.box?.name} Box
                  </h1>
                  <p className="mt-1 text-sm text-muted">
                    Tap any item to drop it into the box. Items require 1 to 3 slots.
                  </p>
                </div>

                {/* Capacity Progress Bar */}
                <div className="card-soft p-4 space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-brown">
                      Box Space: {used} of {capacity} slots used
                    </span>
                    <span
                      className={`text-xs font-medium ${
                        remaining === 0
                          ? "text-emerald-700"
                          : remaining <= 2
                          ? "text-amber-700"
                          : "text-muted"
                      }`}
                    >
                      {remaining === 0 ? "Box is full!" : `${remaining} slot(s) remaining`}
                    </span>
                  </div>

                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-cream">
                    <div
                      className={`h-full transition-all duration-300 rounded-full ${
                        used >= capacity ? "bg-sage-dark" : "bg-sage"
                      }`}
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
                      className={`rounded-full px-3.5 py-1.5 text-xs font-medium shrink-0 transition ${
                        filter === cat
                          ? "bg-sage-dark text-ivory shadow-soft"
                          : "bg-cream text-brown hover:bg-beige/60"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {/* Items Grid */}
                <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3">
                  {visibleItems.map((item) => {
                    const fits = item.slots_used <= remaining;
                    const countInBox = b.placed.filter((p) => p.item.id === item.id).length;
                    const inStock = countInBox < item.stock;
                    const canAdd = fits && inStock;
                    const isShaking = shake === item.id;
                    const Icon = categoryIcons[item.category] || Sparkles;

                    return (
                      <div
                        key={item.id}
                        className={`card-soft group flex flex-col justify-between p-3.5 text-left transition-all ${
                          !canAdd ? "opacity-50 grayscale-[20%]" : "hover:border-sage-dark/40"
                        } ${isShaking ? "animate-shake" : ""}`}
                      >
                        <div>
                          <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-cream flex items-center justify-center p-2">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={
                                item.image_url ||
                                "/images/gift-builder/item-candle-bubble.png"
                              }
                              alt={item.name}
                              className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                            />
                            <span className="absolute left-1.5 top-1.5 rounded-full bg-ivory/90 px-2 py-0.5 text-[10px] font-medium text-brown">
                              {item.slots_used} {item.slots_used === 1 ? "slot" : "slots"}
                            </span>
                            {countInBox > 0 && (
                              <span className="absolute right-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full bg-sage-dark text-[10px] font-medium text-ivory">
                                {countInBox}
                              </span>
                            )}
                          </div>

                          <h4 className="mt-2.5 font-serif text-sm font-medium text-brown line-clamp-1">
                            {item.name}
                          </h4>
                          <p className="text-xs text-muted font-serif">
                            {formatINR(item.price)}
                          </p>
                        </div>

                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!canAdd}
                          onClick={() => tryAdd(item)}
                          className="mt-3 w-full text-xs gap-1"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>{canAdd ? "Add" : !fits ? "No Space" : "Max"}</span>
                        </Button>
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-brown/10">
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
                  <h1 id="personalise-heading" className="font-serif text-3xl text-brown">
                    Step 3: Personalise Details
                  </h1>
                  <p className="mt-1 text-sm text-muted">
                    Choose silk ribbon shades, tissue padding and write an optional heartfelt note.
                  </p>
                </div>

                {/* Swatches: Ribbon Color */}
                <div className="card-soft p-5 space-y-3">
                  <span className="text-sm font-medium text-brown">
                    Ribbon Colour: <span className="text-sage-dark">{b.ribbonColor}</span>
                  </span>
                  <div className="flex flex-wrap gap-3">
                    {RIBBON_COLORS.map((rib) => (
                      <button
                        key={rib.name}
                        type="button"
                        onClick={() => b.setRibbonColor(rib.name)}
                        className={`group flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                          b.ribbonColor === rib.name
                            ? "border-sage-dark bg-ivory shadow-sm"
                            : "border-brown/15 bg-cream hover:bg-beige/60"
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-brown/20"
                          style={{ backgroundColor: rib.hex }}
                        />
                        <span>{rib.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Swatches: Filler / Tissue Shred */}
                <div className="card-soft p-5 space-y-3">
                  <span className="text-sm font-medium text-brown">
                    Tissue &amp; Shred Padding: <span className="text-sage-dark">{b.fillerColor}</span>
                  </span>
                  <div className="flex flex-wrap gap-3">
                    {FILLER_COLORS.map((fil) => (
                      <button
                        key={fil.name}
                        type="button"
                        onClick={() => b.setFillerColor(fil.name)}
                        className={`group flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                          b.fillerColor === fil.name
                            ? "border-sage-dark bg-ivory shadow-sm"
                            : "border-brown/15 bg-cream hover:bg-beige/60"
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-brown/20"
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
                    <span className="text-sm font-medium text-brown">
                      Handwritten Gift Note
                    </span>
                    <span className="text-xs text-muted font-serif">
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
                  <div className="text-right text-[11px] text-muted">
                    {b.note.length} / 140 characters
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-brown/10">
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
                  <h1 id="summary-heading" className="font-serif text-3xl text-brown">
                    Step 4: Review Your Custom Gift
                  </h1>
                  <p className="mt-1 text-sm text-muted">
                    Your bespoke box is assembled and ready to be packed in our studio.
                  </p>
                </div>

                <div className="card-soft p-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-brown/10 pb-3">
                    <span className="font-serif text-lg text-brown">
                      {b.box?.name} Gift Box ({b.placed.length} items)
                    </span>
                    <span className="font-serif text-xl font-medium text-sage-dark">
                      {formatINR(total)}
                    </span>
                  </div>

                  <div className="space-y-2 text-sm text-brown">
                    <p>
                      <span className="text-muted">Ribbon:</span> {b.ribbonColor} ·{" "}
                      <span className="text-muted">Filler:</span> {b.fillerColor}
                    </p>
                    {b.note && (
                      <p className="italic bg-cream/70 p-3 rounded-xl border border-brown/10 font-serif">
                        &quot;{b.note}&quot;
                      </p>
                    )}
                  </div>

                  {/* Chosen item line items */}
                  <div className="divide-y divide-brown/10 pt-2">
                    {b.placed.map((p) => (
                      <div
                        key={p.uid}
                        className="flex items-center justify-between py-2 text-xs sm:text-sm"
                      >
                        <span className="font-medium text-brown">
                          {p.item.name} ({p.item.slots_used} slot)
                        </span>
                        <span>{formatINR(p.item.price)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-brown/10">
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
                    className="flex-1 gap-2 text-base"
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
              <span className="text-xs font-medium uppercase tracking-wider text-muted">
                Live Box Preview
              </span>
              <span className="text-xs text-muted">
                {b.box?.name || "Box"} · {used}/{capacity} Slots
              </span>
            </div>

            {/* Open Box Container */}
            <div className="relative aspect-square w-full overflow-hidden rounded-3xl bg-[#FAF6F0] p-4 sm:p-6 shadow-inner border border-brown/15">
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
                <span className="text-[10px] uppercase font-bold tracking-widest text-ivory/80">
                  Ivory
                </span>
              </div>

              {/* Items Placed Inside the Box (Neat 2D Grid with Framer Motion) */}
              <div className="relative z-10 grid h-full w-full grid-cols-3 sm:grid-cols-4 gap-2.5 p-4 items-center justify-center overflow-hidden">
                <AnimatePresence>
                  {b.placed.map((p) => (
                    <motion.div
                      key={p.uid}
                      initial={{ scale: 0, opacity: 0, y: -20 }}
                      animate={{ scale: 1, opacity: 1, y: 0 }}
                      exit={{ scale: 0, opacity: 0 }}
                      transition={{ type: "spring", stiffness: 380, damping: 25 }}
                      className={`relative aspect-square rounded-2xl bg-white/40 p-1.5 shadow-sm backdrop-blur-[2px] border border-white/50 group flex items-center justify-center ${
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
                        className="absolute -top-1.5 -right-1.5 grid h-5 w-5 place-items-center rounded-full bg-rose-500 text-white opacity-0 group-hover:opacity-100 transition-opacity shadow"
                        aria-label={`Remove ${p.item.name}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </motion.div>
                  ))}
                </AnimatePresence>

                {b.placed.length === 0 && (
                  <div className="col-span-full flex flex-col items-center justify-center text-center p-6 text-muted">
                    <Sparkles className="h-6 w-6 text-sage-dark/40 mb-2" />
                    <p className="font-serif text-lg text-brown/70">Your box is open</p>
                    <p className="text-xs text-muted">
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
                  className="absolute bottom-4 left-4 right-4 z-20 rounded-xl bg-ivory/95 p-3.5 shadow-soft border border-brown/20 backdrop-blur-sm text-center"
                >
                  <p className="text-[10px] uppercase tracking-wider text-sage-dark font-medium">
                    Handwritten Card
                  </p>
                  <p className="font-script text-xl text-brown mt-0.5 leading-snug line-clamp-2">
                    &quot;{b.note}&quot;
                  </p>
                </motion.div>
              )}
            </div>

            {/* Quick Helper below preview */}
            <div className="text-xs text-muted flex items-center justify-between">
              <span>Hover over any item inside to remove it</span>
              <button
                type="button"
                onClick={() => b.reset()}
                className="text-muted hover:text-brown underline"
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
