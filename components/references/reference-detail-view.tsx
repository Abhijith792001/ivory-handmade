"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Heart, MessageCircle, ShoppingBag, Clock, Sparkles, ZoomIn, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { IvoryLoader } from "@/components/brand/loader";
import { Sprig } from "@/components/brand/botanical";
import { useHydrated } from "@/lib/hooks";
import { formatDate, formatINR, isoDateFromToday } from "@/lib/utils";
import { waLink } from "@/lib/whatsapp";
import { useCart } from "@/store/cart";
import { useLocalStore } from "@/store/local-store";
import type { DesignReference } from "@/types";
import { compressImageFile } from "@/lib/image-compress";

interface Props {
  initialRef: DesignReference | null;
  slug: string;
  initialSimilar: DesignReference[];
}

export function ReferenceDetailView({ initialRef, slug, initialSimilar }: Props) {
  const hydrated = useHydrated();
  const localRefs = useLocalStore((s) => s.references);
  const addCartItem = useCart((s) => s.add);

  // Fallback to localStore version after hydration if edited or created in this browser
  const ref = useMemo(() => {
    if (!hydrated) return initialRef;
    const fromStore = localRefs.find((r) => r.slug === slug || (initialRef && r.id === initialRef.id));
    return fromStore || initialRef;
  }, [hydrated, localRefs, slug, initialRef]);

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);

  // Form customisation state
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [photoValues, setPhotoValues] = useState<Record<string, string>>({});
  const [changesNote, setChangesNote] = useState("");
  const lead = ref ? ref.leadDays || 2 : 2;
  const [minDeliveryDate, setMinDeliveryDate] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [added, setAdded] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState<string | null>(null);

  useEffect(() => {
    const min = isoDateFromToday(lead);
    setMinDeliveryDate(min);
    setDeliveryDate((prev) => (prev && prev >= min ? prev : min));
  }, [lead]);

  if (!hydrated && !initialRef) {
    return <IvoryLoader className="py-24" compact />;
  }

  if (!ref) {
    return (
      <div className="container flex flex-col items-center py-24 text-center">
        <Sprig className="h-32 w-20 opacity-70" />
        <h1 className="mt-4 font-serif text-3xl text-brown">Design reference not found</h1>
        <p className="mt-2 max-w-sm text-muted">It may have been removed or moved to drafts.</p>
        <Button asChild className="mt-6">
          <Link href="/references">Browse design ideas</Link>
        </Button>
      </div>
    );
  }

  const images = ref.images.length > 0 ? ref.images : ["/images/products/botanical-pressed-leaf-frame.jpg"];
  const currentImage = images[activeImageIndex] || images[0];

  const resolveFieldsByLabel = () => {
    const out: Record<string, string> = {};
    for (const f of ref.customisableFields ?? []) {
      if (f.type === "photo") continue;
      const val = f.type === "select" ? (fieldValues[f.id] ?? f.options?.[0] ?? "") : (fieldValues[f.id] ?? "");
      if (val.trim()) out[f.label] = val.trim();
    }
    return out;
  };

  const handlePhotoUpload = async (fieldId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(fieldId);
    try {
      const dataUrl = await compressImageFile(file, 1200, 0.75);
      setPhotoValues((prev) => ({ ...prev, [fieldId]: dataUrl }));
    } catch {
      alert("Could not process photo. Please try a different image.");
    } finally {
      setUploadingPhoto(null);
      e.target.value = "";
    }
  };

  const handleAddToCart = () => {
    if (ref.price == null) return;

    // Validate required fields using resolved defaults for select fields
    for (const field of ref.customisableFields ?? []) {
      if (field.required) {
        if (field.type === "photo" && !photoValues[field.id]) {
          alert(`Please upload: ${field.label}`);
          return;
        }
        if (field.type !== "photo") {
          const val = field.type === "select" ? (fieldValues[field.id] ?? field.options?.[0] ?? "") : (fieldValues[field.id] ?? "");
          if (!val.trim()) {
            alert(`Please fill in: ${field.label}`);
            return;
          }
        }
      }
    }

    const labelledFields = resolveFieldsByLabel();
    const cartKey = `ref-${ref.id}-${Date.now()}`;
    addCartItem({
      kind: "reference",
      key: cartKey,
      referenceId: ref.id,
      slug: ref.slug,
      name: ref.title,
      image: currentImage,
      unitPrice: ref.price,
      quantity: 1,
      fields: Object.keys(labelledFields).length > 0 ? labelledFields : undefined,
      photos: Object.keys(photoValues).length > 0 ? photoValues : undefined,
      note: changesNote.trim() || undefined,
      deliveryDate: deliveryDate || undefined,
    });

    setAdded(true);
    setTimeout(() => setAdded(false), 2500);
  };

  // WhatsApp Enquiry Link
  const buildWhatsAppText = () => {
    const lines = [
      `Hello Ivory ♡ I am looking at your design reference: "${ref.title}"`,
      `Link: ${typeof window !== "undefined" ? window.location.href : `/references/${ref.slug}`}`,
    ];
    if (ref.price !== null) {
      lines.push(`Price: ${ref.priceIsStarting ? "From " : ""}${formatINR(ref.price)}`);
    } else {
      lines.push("Price: Price on request");
    }

    const fieldEntries = Object.entries(resolveFieldsByLabel());
    if (fieldEntries.length > 0) {
      lines.push("");
      lines.push("My choices:");
      fieldEntries.forEach(([k, v]) => lines.push(`- ${k}: ${v}`));
    }
    if (changesNote.trim()) {
      lines.push("");
      lines.push(`Changes / ideas I want: "${changesNote.trim()}"`);
    }
    if (deliveryDate) {
      lines.push(`Needed by: ${formatDate(deliveryDate)}`);
    }
    return lines.join("\n");
  };

  return (
    <div className="container py-10 md:py-16">
      {/* Breadcrumb */}
      <nav className="mb-6 flex items-center gap-2 text-[13px] text-muted">
        <Link href="/" className="hover:text-brown">Home</Link>
        <span>/</span>
        <Link href="/references" className="hover:text-brown">Design Ideas</Link>
        <span>/</span>
        <span className="text-brown truncate max-w-xs">{ref.title}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
        {/* Left: Gallery */}
        <div className="space-y-4">
          <div className="relative aspect-[4/5] w-full overflow-hidden rounded-3xl bg-cream border border-brown/10 shadow-soft">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={currentImage}
              alt={ref.imageAlt || ref.title}
              className="h-full w-full object-cover cursor-zoom-in"
              onClick={() => setZoomOpen(true)}
            />
            {ref.isPastOrder && (
              <span className="absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-ivory/95 backdrop-blur-md px-3 py-1.5 text-[12px] font-medium tracking-wide text-brown shadow-sm">
                <Heart className="h-3.5 w-3.5 fill-sage-dark text-sage-dark" /> Made for a customer
              </span>
            )}
            <button
              onClick={() => setZoomOpen(true)}
              className="absolute bottom-4 right-4 grid h-10 w-10 place-items-center rounded-full bg-ivory/90 backdrop-blur-md text-brown shadow-soft hover:bg-ivory"
              aria-label="Zoom image"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
          </div>

          {/* Thumbnails */}
          {images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-none">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveImageIndex(idx)}
                  className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                    activeImageIndex === idx ? "border-sage-dark ring-2 ring-sage-light" : "border-brown/10 opacity-70 hover:opacity-100"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Details & Order Form */}
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <span className="text-[12px] uppercase tracking-wider text-sage-dark font-medium bg-sage-50 px-2.5 py-1 rounded-full">
              {ref.category}
            </span>
            <span className="flex items-center gap-1 text-[13px] text-muted">
              <Clock className="h-3.5 w-3.5" /> Ready in {ref.leadDays} days
            </span>
          </div>

          <h1 className="mt-3 font-serif text-3xl sm:text-4xl text-brown leading-tight">{ref.title}</h1>

          <div className="mt-4 flex items-baseline gap-3 pb-6 border-b border-brown/10">
            {ref.price !== null ? (
              <div className="flex items-baseline gap-2">
                {ref.priceIsStarting && <span className="text-[15px] text-muted font-sans">From</span>}
                <span className="font-serif text-3xl text-brown">{formatINR(ref.price)}</span>
              </div>
            ) : (
              <div className="text-xl font-serif text-sage-dark italic">Price on request / Custom order</div>
            )}
          </div>

          <p className="mt-6 text-[16px] text-ink leading-relaxed whitespace-pre-line">{ref.description}</p>

          {/* Customisation Form */}
          <div className="mt-8 space-y-6 rounded-2xl bg-ivory/60 p-6 border border-brown/10">
            <h2 className="font-serif text-xl text-brown flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-sage-dark" /> Customise this design
            </h2>

            {ref.customisableFields && ref.customisableFields.length > 0 && (
              <div className="space-y-4">
                {ref.customisableFields.map((f) => (
                  <div key={f.id} className="space-y-1.5">
                    <Label className="text-[14px] font-medium text-brown">
                      {f.label} {f.required && <span className="text-destructive">*</span>}
                    </Label>

                    {f.type === "text" && (
                      <Input
                        type="text"
                        placeholder={f.placeholder || `Enter ${f.label.toLowerCase()}`}
                        value={fieldValues[f.id] || ""}
                        onChange={(e) => setFieldValues((prev) => ({ ...prev, [f.id]: e.target.value }))}
                        className="bg-ivory border-brown/15"
                      />
                    )}

                    {f.type === "select" && (
                      <Select
                        value={fieldValues[f.id] || f.options?.[0] || ""}
                        onChange={(e) => setFieldValues((prev) => ({ ...prev, [f.id]: e.target.value }))}
                        className="bg-ivory border-brown/15"
                      >
                        {f.options?.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </Select>
                    )}

                    {f.type === "photo" && (
                      <div className="space-y-2">
                        <Input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handlePhotoUpload(f.id, e)}
                          className="bg-ivory border-brown/15 text-[13px]"
                        />
                        {uploadingPhoto === f.id && <p className="text-[12px] text-muted">Compressing photo...</p>}
                        {photoValues[f.id] && (
                          <div className="flex items-center gap-2 text-[12px] text-sage-dark">
                            <Check className="h-3.5 w-3.5" /> Photo attached
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Changes note */}
            <div className="space-y-1.5">
              <Label className="text-[14px] font-medium text-brown">
                Changes you want / custom ideas
              </Label>
              <Textarea
                placeholder="e.g. Can we use blush and peach flowers instead? Add a handwritten anniversary note..."
                value={changesNote}
                onChange={(e) => setChangesNote(e.target.value)}
                rows={3}
                className="bg-ivory border-brown/15"
              />
            </div>

            {/* Delivery Date */}
            <div className="space-y-1.5">
              <Label className="text-[14px] font-medium text-brown">
                Requested delivery date (min {ref.leadDays} days)
              </Label>
              <Input
                type="date"
                min={minDeliveryDate}
                value={deliveryDate}
                onChange={(e) => setDeliveryDate(e.target.value)}
                className="bg-ivory border-brown/15"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            {ref.price !== null ? (
              <>
                <Button
                  size="lg"
                  onClick={handleAddToCart}
                  className="flex-1 rounded-full text-[15px]"
                >
                  {added ? (
                    <>
                      <Check className="h-4 w-4 mr-2" /> Added to bag!
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="h-4 w-4 mr-2" /> Order this design ({formatINR(ref.price)})
                    </>
                  )}
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="rounded-full border-sage-dark text-sage-dark hover:bg-sage-50"
                >
                  <a href={waLink(buildWhatsAppText())} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="h-4 w-4 mr-2" /> Ask on WhatsApp
                  </a>
                </Button>
              </>
            ) : (
              <Button
                asChild
                size="lg"
                className="w-full rounded-full bg-sage-dark hover:bg-sage-dark/90 text-ivory"
              >
                <a href={waLink(buildWhatsAppText())} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="h-4 w-4 mr-2" /> Enquire / Order on WhatsApp
                </a>
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Tap-to-zoom modal */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setZoomOpen(false)}
        >
          <div className="relative max-h-[90vh] max-w-[90vw] overflow-hidden rounded-2xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={currentImage} alt="" className="max-h-[90vh] max-w-[90vw] object-contain" />
            <button
              onClick={() => setZoomOpen(false)}
              className="absolute top-4 right-4 rounded-full bg-black/60 px-3 py-1.5 text-[13px] text-white hover:bg-black/80"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Similar Designs Row */}
      {initialSimilar && initialSimilar.length > 0 && (
        <div className="mt-24 border-t border-brown/10 pt-16">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl sm:text-3xl text-brown">Similar designs you might like</h2>
            <Link href="/references" className="text-[14px] text-sage-dark hover:underline">
              View all
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:gap-6">
            {initialSimilar.map((item) => (
              <Link
                key={item.id}
                href={`/references/${item.slug}`}
                className="group rounded-2xl bg-ivory border border-brown/10 overflow-hidden shadow-soft hover:shadow-lift transition duration-300"
              >
                <div className="aspect-[4/5] overflow-hidden bg-cream">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.images[0] || "/images/products/botanical-pressed-leaf-frame.jpg"}
                    alt={item.title}
                    className="h-full w-full object-cover group-hover:scale-[1.03] transition duration-500"
                  />
                </div>
                <div className="p-3">
                  <p className="font-serif text-[16px] text-brown group-hover:text-sage-dark truncate">
                    {item.title}
                  </p>
                  <p className="mt-1 text-[13px] font-medium text-ink">
                    {item.price !== null ? (
                      <span>{item.priceIsStarting ? "From " : ""}{formatINR(item.price)}</span>
                    ) : (
                      <span className="italic text-muted">Price on request</span>
                    )}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
