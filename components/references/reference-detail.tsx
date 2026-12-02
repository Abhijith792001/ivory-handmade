"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Calendar,
  Clock,
  ChevronRight,
  MessageCircle,
  Share2,
  Sparkles,
  Upload,
  ZoomIn,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Price } from "@/components/ui/price";
import { WhatsAppIcon } from "@/components/layout/whatsapp-float";
import { SmartImage } from "@/components/ui/smart-image";
import { IvoryLoader } from "@/components/brand/loader";
import { Sprig } from "@/components/brand/botanical";
import { useCart } from "@/store/cart";
import { useHydrated } from "@/lib/hooks";
import { listReferences } from "@/lib/local-db";
import { formatINR, formatDate, isoDateFromToday } from "@/lib/utils";
import { waLink } from "@/lib/whatsapp";
import type { DesignReference } from "@/types/references";

interface ReferenceDetailProps {
  initialReference: DesignReference | null;
  slug: string;
  allReferences: DesignReference[];
}

export function ReferenceDetail({ initialReference, slug, allReferences }: ReferenceDetailProps) {
  const router = useRouter();
  const addItem = useCart((s) => s.add);
  const hydrated = useHydrated();

  const [localRefs, setLocalRefs] = useState<DesignReference[]>([]);
  useEffect(() => {
    try {
      setLocalRefs(listReferences());
    } catch {
      // Ignore storage read error
    }
  }, []);

  const reference = useMemo(() => {
    if (hydrated && localRefs.length > 0) {
      const fromLocal = localRefs.find((r) => r.slug === slug || (initialReference && r.id === initialReference.id));
      if (fromLocal) return fromLocal;
    }
    return initialReference;
  }, [hydrated, localRefs, slug, initialReference]);

  const similar = useMemo(() => {
    if (!reference) return [];
    const pool = hydrated && localRefs.length > 0 ? localRefs : allReferences;
    return pool.filter(
      (r) =>
        r.isActive !== false &&
        r.id !== reference.id &&
        (r.category === reference.category ||
          r.occasionTags?.some((o) => reference.occasionTags?.includes(o)))
    );
  }, [reference, hydrated, localRefs, allReferences]);

  // Gallery state
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);

  // Customisation form state
  const [customValues, setCustomValues] = useState<Record<string, string>>({});
  const [photoPreviews, setPhotoPreviews] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState("");
  const leadDays = reference?.leadDays ?? 2;
  const [minDeliveryDate, setMinDeliveryDate] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const min = isoDateFromToday(leadDays);
    setMinDeliveryDate(min);
    setDeliveryDate((prev) => (prev && prev >= min ? prev : min));
  }, [leadDays]);

  if (!hydrated && !reference) {
    return <IvoryLoader className="py-24" compact />;
  }

  if (!reference) {
    return (
      <div className="container flex flex-col items-center py-24 text-center">
        <Sprig className="h-32 w-20 opacity-70" />
        <h1 className="mt-4 font-serif text-3xl text-text">Design idea not found</h1>
        <p className="mt-2 max-w-sm text-text-muted">It may have been removed or moved to drafts.</p>
        <Button asChild className="mt-6">
          <Link href="/references">Browse design ideas</Link>
        </Button>
      </div>
    );
  }

  // Handle custom fields
  const handleTextChange = (fieldName: string, val: string) => {
    setCustomValues((prev) => ({ ...prev, [fieldName]: val }));
  };

  const handlePhotoUpload = (fieldName: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result as string;
      setPhotoPreviews((prev) => ({ ...prev, [fieldName]: result }));
      setCustomValues((prev) => ({ ...prev, [fieldName]: `[Photo attached: ${file.name}]` }));
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  // Add to cart
  const handleOrder = () => {
    setError(null);
    if (reference.price === null) return;

    // Validate required customisable fields
    for (const field of reference.customisableFields) {
      if (field.required && !customValues[field.name]?.trim() && !photoPreviews[field.name]) {
        setError(`Please fill in "${field.name}" to proceed`);
        return;
      }
    }

    if (!deliveryDate || deliveryDate < minDeliveryDate) {
      setError(`Delivery date must be at least ${reference.leadDays} days from today`);
      return;
    }

    const itemKey = `ref-${reference.id}-${Date.now()}`;
    addItem({
      kind: "reference",
      key: itemKey,
      referenceId: reference.id,
      slug: reference.slug,
      name: reference.title,
      image: reference.images[0],
      unitPrice: reference.price,
      quantity: 1,
      customValues,
      notes: notes.trim() || undefined,
      deliveryDate,
    });

    router.push("/cart");
  };

  // Pre-filled WhatsApp message
  const makeWhatsAppMessage = () => {
    const lines = [
      `Hi Ivory! ♡ I'm interested in the "${reference.title}" design idea.`,
      `Link: ${typeof window !== "undefined" ? window.location.href : `/references/${reference.slug}`}`,
    ];

    if (reference.price !== null) {
      lines.push(`Price: ${formatINR(reference.price)}`);
    }

    const fieldEntries = Object.entries(customValues);
    if (fieldEntries.length > 0) {
      lines.push("");
      lines.push("My customisation details:");
      for (const [k, v] of fieldEntries) {
        lines.push(`• ${k}: ${v}`);
      }
    }

    if (notes.trim()) {
      lines.push(`• Changes requested: "${notes.trim()}"`);
    }

    if (deliveryDate) {
      lines.push(`• Needed by: ${formatDate(deliveryDate)}`);
    }

    lines.push("");
    lines.push("Could you help me with this custom piece?");
    return lines.join("\n");
  };

  // Share link
  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: reference.title,
        text: reference.description,
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const images = reference.images.length > 0 ? reference.images : ["/images/products/botanical-pressed-leaf-frame.jpg"];

  return (
    <div className="py-8 sm:py-12">
      <div className="container max-w-6xl">
        {/* Breadcrumb */}
        <nav className="mb-6 flex items-center gap-2 text-[13px] text-text-muted" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-text">Home</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link href="/references" className="hover:text-text">Design Ideas</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="truncate text-text font-medium">{reference.title}</span>
        </nav>

        <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
          {/* Left Column: Gallery */}
          <div className="space-y-4">
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-3xl bg-ivory border border-border shadow-card">
              <SmartImage
                src={images[activeImageIdx]}
                alt={reference.imageAlt || reference.title}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />

              {/* Badges on main image */}
              <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                {reference.isPastOrder && (
                  <span className="rounded-full bg-surface/95 border border-border px-3 py-1 text-[12px] font-medium tracking-wide text-text shadow-sm backdrop-blur-sm">
                    Made for customer
                  </span>
                )}
                {reference.isFeatured && (
                  <span className="rounded-full bg-terracotta px-3 py-1 text-[12px] font-medium tracking-wide text-white shadow-sm">
                    Featured
                  </span>
                )}
              </div>

              {/* Zoom Button */}
              <button
                onClick={() => setZoomOpen(true)}
                className="absolute bottom-4 right-4 grid h-10 w-10 place-items-center rounded-full bg-surface/90 border border-border text-text shadow-sm backdrop-blur-sm transition-transform hover:scale-105"
                aria-label="Zoom image"
              >
                <ZoomIn className="h-5 w-5" />
              </button>
            </div>

            {/* Thumbnail selector (if multiple images) */}
            {images.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none">
                {images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImageIdx(i)}
                    className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 transition ${
                      activeImageIdx === i ? "border-sage shadow-card" : "border-border opacity-70 hover:opacity-100"
                    }`}
                  >
                    <SmartImage src={img} alt="" fill sizes="80px" className="object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Details & Customisation Form */}
          <div className="space-y-6">
            <div>
              <div className="flex items-center justify-between">
                <span className="label text-sage">{reference.category}</span>
                <button
                  onClick={handleShare}
                  className="flex items-center gap-1.5 text-[13px] text-text-muted hover:text-text"
                  aria-label="Share"
                >
                  <Share2 className="h-4 w-4" />
                  <span>{copied ? "Copied!" : "Share"}</span>
                </button>
              </div>

              <h1 className="mt-2 font-serif text-3xl text-text sm:text-4xl">
                {reference.title}
              </h1>

              {/* Price & Lead time */}
              <div className="mt-4 flex flex-wrap items-center gap-4 border-b border-border pb-5">
                <div>
                  {reference.price === null ? (
                    <span className="font-sans text-xl font-medium text-sage">
                      Price on request
                    </span>
                  ) : (
                    <Price value={reference.price} from={reference.priceIsStarting} size="xl" />
                  )}
                </div>

                <div className="flex items-center gap-1.5 rounded-full bg-ivory border border-border px-3.5 py-1 text-[13px] text-text">
                  <Clock className="h-3.5 w-3.5 text-sage" />
                  <span>Ready in {reference.leadDays} days</span>
                </div>
              </div>
            </div>

            {/* Description */}
            <p className="text-base leading-relaxed text-text">
              {reference.description}
            </p>

            {/* Customisation Form Card */}
            <div className="card-soft space-y-5 p-6">
              <h2 className="flex items-center gap-2 font-serif text-2xl text-text">
                <Sparkles className="h-4 w-4 text-sage" />
                <span>Customise this design</span>
              </h2>

              {/* Dynamic Customisable Fields */}
              {reference.customisableFields && reference.customisableFields.length > 0 ? (
                <div className="space-y-4">
                  {reference.customisableFields.map((field) => (
                    <div key={field.id} className="space-y-1.5">
                      <Label htmlFor={field.id} className="text-[14px]">
                        {field.name}
                        {field.required ? (
                          <span className="ml-1 text-destructive">*</span>
                        ) : (
                          <span className="ml-1 text-[12px] text-text-muted font-normal">(optional)</span>
                        )}
                      </Label>

                      {field.type === "text" && (
                        <Input
                          id={field.id}
                          placeholder={field.placeholder || `Enter ${field.name.toLowerCase()}`}
                          value={customValues[field.name] || ""}
                          onChange={(e) => handleTextChange(field.name, e.target.value)}
                        />
                      )}

                      {field.type === "select" && (
                        <select
                          id={field.id}
                          value={customValues[field.name] || ""}
                          onChange={(e) => handleTextChange(field.name, e.target.value)}
                          className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-text focus:border-sage focus:outline-none"
                        >
                          <option value="">Choose an option...</option>
                          {field.options?.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      )}

                      {field.type === "photo" && (
                        <div className="space-y-2">
                          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-ivory/60 p-4 text-center transition hover:border-sage hover:bg-ivory">
                            <Upload className="h-4 w-4 text-sage" />
                            <span className="text-[13px] text-text font-medium">
                              {photoPreviews[field.name] ? "Change uploaded photo" : "Upload your photo (JPG/PNG/HEIC)"}
                            </span>
                            <input
                              type="file"
                              accept="image/*,.heic,.heif"
                              onChange={(e) => handlePhotoUpload(field.name, e)}
                              className="hidden"
                            />
                          </label>

                          {photoPreviews[field.name] && (
                            <div className="relative h-20 w-20 overflow-hidden rounded-xl border border-border">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={photoPreviews[field.name]}
                                alt="Preview"
                                className="h-full w-full object-cover"
                              />
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : null}

              {/* "Changes you want" Field */}
              <div className="space-y-1.5">
                <Label htmlFor="ref-notes" className="text-[14px]">
                  Changes you want
                  <span className="ml-1 text-[12px] text-text-muted font-normal">(colours, layout, special requests)</span>
                </Label>
                <Textarea
                  id="ref-notes"
                  rows={2}
                  placeholder="e.g. Can we use warm beige tones and add our anniversary date in gold lettering?"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              {/* Delivery Date Picker */}
              <div className="space-y-1.5">
                <Label htmlFor="ref-date" className="flex items-center gap-1.5 text-[14px]">
                  <Calendar className="h-3.5 w-3.5 text-sage" />
                  <span>Wanted by date</span>
                </Label>
                <Input
                  id="ref-date"
                  type="date"
                  min={minDeliveryDate}
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                />
                <p className="text-[13px] text-text-muted">
                  Requires at least {reference.leadDays} days craft lead time. Earliest available: {formatDate(minDeliveryDate)}.
                </p>
              </div>

              {/* Error Message */}
              {error && (
                <p role="alert" className="text-[14px] text-destructive">
                  {error}
                </p>
              )}

              {/* Action Buttons */}
              <div className="flex flex-col gap-3 pt-2">
                {reference.price !== null && (
                  <Button
                    size="lg"
                    onClick={handleOrder}
                    className="w-full text-base font-medium"
                  >
                    Order this design · {formatINR(reference.price)}
                  </Button>
                )}

                <Button
                  asChild
                  variant={reference.price === null ? "default" : "outline"}
                  size="lg"
                  className="w-full text-base"
                >
                  <a
                    href={waLink(makeWhatsAppMessage())}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <WhatsAppIcon className="h-5 w-5" />
                    <span>Ask on WhatsApp</span>
                  </a>
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Similar Designs Section */}
        {similar && similar.length > 0 && (
          <div className="mt-20 border-t border-border pt-16">
            <div className="flex items-center justify-between">
              <div>
                <p className="label text-sage">Curated Selection</p>
                <h2 className="font-serif text-2xl text-text sm:text-3xl">Similar Designs</h2>
              </div>
              <Button asChild variant="ghost">
                <Link href="/references">View all designs</Link>
              </Button>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {similar.slice(0, 4).map((sim) => (
                <Link
                  key={sim.id}
                  href={`/references/${sim.slug}`}
                  className="card-soft group overflow-hidden transition hover:-translate-y-1 hover:shadow-card"
                >
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-ivory">
                    <SmartImage
                      src={sim.images[0]}
                      alt={sim.title}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-4">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-text-muted">{sim.category}</p>
                    <p className="mt-1 text-[16px] font-medium leading-snug text-text transition-colors group-hover:text-sage">
                      {sim.title}
                    </p>
                    <div className="mt-2">
                      {sim.price === null ? (
                        <span className="text-[14px] font-medium text-sage">Price on request</span>
                      ) : (
                        <Price value={sim.price} from={sim.priceIsStarting} size="sm" />
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Fullscreen Zoom Modal */}
      {zoomOpen && (
        <div
          onClick={() => setZoomOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-text/80 p-4 backdrop-blur-sm"
        >
          <div className="relative max-h-[90vh] max-w-4xl overflow-hidden rounded-2xl bg-surface border border-border p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={images[activeImageIdx]}
              alt={reference.title}
              className="max-h-[85vh] w-auto rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
