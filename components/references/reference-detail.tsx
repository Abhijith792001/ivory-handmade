"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Calendar,
  Clock,
  Check,
  ChevronRight,
  Heart,
  MessageCircle,
  Share2,
  Sparkles,
  Upload,
  ZoomIn,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { WhatsAppIcon } from "@/components/layout/whatsapp-float";
import { SmartImage } from "@/components/ui/smart-image";
import { useCart } from "@/store/cart";
import { formatINR, formatDate, isoDateFromToday } from "@/lib/utils";
import { waLink } from "@/lib/whatsapp";
import type { DesignReference } from "@/types/references";

interface ReferenceDetailProps {
  reference: DesignReference;
  similar: DesignReference[];
}

export function ReferenceDetail({ reference, similar }: ReferenceDetailProps) {
  const router = useRouter();
  const addItem = useCart((s) => s.add);

  // Gallery state
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);

  // Customisation form state
  const [customValues, setCustomValues] = useState<Record<string, string>>({});
  const [photoPreviews, setPhotoPreviews] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState("");
  const minDeliveryDate = isoDateFromToday(reference.leadDays);
  const [deliveryDate, setDeliveryDate] = useState(minDeliveryDate);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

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
        <nav className="mb-6 flex items-center gap-2 text-[13px] text-muted" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-brown">Home</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link href="/references" className="hover:text-brown">Design Ideas</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="truncate text-brown">{reference.title}</span>
        </nav>

        <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
          {/* Left Column: Gallery */}
          <div className="space-y-4">
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-3xl bg-cream shadow-soft">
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
                  <span className="rounded-full bg-ivory/95 px-3 py-1 text-[12px] font-medium tracking-wide text-sage-dark shadow-sm backdrop-blur-sm">
                    Made for customer
                  </span>
                )}
                {reference.isFeatured && (
                  <span className="rounded-full bg-sage-dark px-3 py-1 text-[12px] font-medium tracking-wide text-ivory shadow-sm">
                    Featured
                  </span>
                )}
              </div>

              {/* Zoom Button */}
              <button
                onClick={() => setZoomOpen(true)}
                className="absolute bottom-4 right-4 grid h-10 w-10 place-items-center rounded-full bg-ivory/90 text-brown shadow-sm backdrop-blur-sm transition-transform hover:scale-105"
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
                      activeImageIdx === i ? "border-sage-dark shadow-soft" : "border-transparent opacity-70 hover:opacity-100"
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
                <span className="label text-sage-dark">{reference.category}</span>
                <button
                  onClick={handleShare}
                  className="flex items-center gap-1.5 text-[13px] text-muted hover:text-brown"
                  aria-label="Share"
                >
                  <Share2 className="h-4 w-4" />
                  <span>{copied ? "Copied!" : "Share"}</span>
                </button>
              </div>

              <h1 className="mt-2 font-serif text-3xl text-brown sm:text-4xl">
                {reference.title}
              </h1>

              {/* Price & Lead time */}
              <div className="mt-4 flex flex-wrap items-center gap-4 border-b border-brown/10 pb-5">
                <div>
                  {reference.price === null ? (
                    <span className="font-serif text-2xl text-sage-dark">
                      Price on request
                    </span>
                  ) : (
                    <div className="flex items-baseline gap-1.5">
                      {reference.priceIsStarting && (
                        <span className="text-sm text-muted">From</span>
                      )}
                      <span className="font-serif text-3xl font-medium text-brown">
                        {formatINR(reference.price)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 rounded-full bg-cream px-3 py-1 text-[13px] text-brown">
                  <Clock className="h-3.5 w-3.5 text-sage-dark" />
                  <span>Ready in {reference.leadDays} days</span>
                </div>
              </div>
            </div>

            {/* Description */}
            <p className="text-base leading-relaxed text-ink">
              {reference.description}
            </p>

            {/* Customisation Form Card */}
            <div className="card-soft space-y-5 p-6">
              <h2 className="flex items-center gap-2 font-serif text-xl text-brown">
                <Sparkles className="h-4 w-4 text-sage-dark" />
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
                          <span className="ml-1 text-[12px] text-muted font-normal">(optional)</span>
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
                          className="w-full rounded-xl border border-brown/20 bg-ivory px-3.5 py-2.5 text-sm text-brown focus:border-sage-dark focus:outline-none"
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
                          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-brown/20 bg-ivory/60 p-4 text-center transition hover:border-sage-dark hover:bg-cream">
                            <Upload className="h-4 w-4 text-sage-dark" />
                            <span className="text-[13px] text-brown">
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
                            <div className="relative h-20 w-20 overflow-hidden rounded-xl border border-brown/15">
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
                  <span className="ml-1 text-[12px] text-muted font-normal">(colours, layout, special requests)</span>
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
                  <Calendar className="h-3.5 w-3.5 text-sage-dark" />
                  <span>Wanted by date</span>
                </Label>
                <Input
                  id="ref-date"
                  type="date"
                  min={minDeliveryDate}
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                />
                <p className="text-[12px] text-muted">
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
          <div className="mt-20 border-t border-brown/10 pt-16">
            <div className="flex items-center justify-between">
              <div>
                <p className="label text-sage-dark">Curated Selection</p>
                <h2 className="font-serif text-2xl text-brown sm:text-3xl">Similar Designs</h2>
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
                  className="card-soft group overflow-hidden transition hover:-translate-y-1 hover:shadow-soft"
                >
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-cream">
                    <SmartImage
                      src={sim.images[0]}
                      alt={sim.title}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-4">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-muted">{sim.category}</p>
                    <p className="mt-1 font-serif text-lg leading-snug text-brown transition-colors group-hover:text-sage-dark">
                      {sim.title}
                    </p>
                    <p className="mt-2 font-medium text-brown">
                      {sim.price === null ? "Price on request" : formatINR(sim.price)}
                    </p>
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-brown/80 p-4 backdrop-blur-sm"
        >
          <div className="relative max-h-[90vh] max-w-4xl overflow-hidden rounded-2xl bg-ivory">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={images[activeImageIdx]}
              alt={reference.title}
              className="max-h-[85vh] w-auto object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
