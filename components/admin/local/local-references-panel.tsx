"use client";
import { useState } from "react";
import { Plus, Trash2, Edit3, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { formatINR, slugify, uid } from "@/lib/utils";
import type { CustomisableField, DefaultCostLine, DesignReference, Occasion } from "@/types";
import { useLocalStore } from "@/store/local-store";
import { compressImageFile } from "@/lib/image-compress";

const OCCASIONS: { value: Occasion; label: string }[] = [
  { value: "birthday", label: "Birthday" },
  { value: "anniversary", label: "Anniversary" },
  { value: "wedding", label: "Wedding" },
  { value: "baby", label: "Baby" },
  { value: "festival", label: "Festival" },
  { value: "corporate", label: "Corporate" },
];

export function LocalReferencesPanel() {
  const references = useLocalStore((s) => s.references);
  const categories = useLocalStore((s) => s.expenseCategories);
  const saveReference = useLocalStore((s) => s.saveReference);
  const deleteReference = useLocalStore((s) => s.deleteReference);
  const bulkAddReferences = useLocalStore((s) => s.bulkAddReferences);

  const [editingRef, setEditingRef] = useState<DesignReference | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [bulkUploading, setBulkUploading] = useState(false);

  // Form states for add / edit
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [category, setCategory] = useState("Frames");
  const [images, setImages] = useState<string[]>([]);
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState<string>("890");
  const [priceIsStarting, setPriceIsStarting] = useState(false);
  const [priceOnRequest, setPriceOnRequest] = useState(false);
  const [occasionTags, setOccasionTags] = useState<Occasion[]>([]);
  const [leadDays, setLeadDays] = useState(3);
  const [isActive, setIsActive] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPastOrder, setIsPastOrder] = useState(false);
  const [sortOrder, setSortOrder] = useState(10);
  const [customFields, setCustomFields] = useState<CustomisableField[]>([]);
  const [defaultCost, setDefaultCost] = useState<DefaultCostLine[]>([]);
  const [imageUploading, setImageUploading] = useState(false);

  const openEditor = (ref?: DesignReference) => {
    if (ref) {
      setEditingRef(ref);
      setIsCreating(false);
      setTitle(ref.title);
      setSlug(ref.slug);
      setCategory(ref.category);
      setImages(ref.images || []);
      setDescription(ref.description || "");
      setPrice(ref.price !== null ? String(ref.price) : "");
      setPriceIsStarting(ref.priceIsStarting);
      setPriceOnRequest(ref.price === null);
      setOccasionTags(ref.occasionTags || []);
      setLeadDays(ref.leadDays || 2);
      setIsActive(ref.isActive);
      setIsFeatured(ref.isFeatured);
      setIsPastOrder(ref.isPastOrder);
      setSortOrder(ref.sortOrder || 10);
      setCustomFields((ref.customisableFields || []).map((f) => ({ ...f, options: f.options ? [...f.options] : undefined })));
      setDefaultCost((ref.defaultCost || []).map((c) => ({ ...c })));
    } else {
      setEditingRef(null);
      setIsCreating(true);
      setTitle("");
      setSlug("");
      setCategory("Frames");
      setImages(["/images/products/botanical-pressed-leaf-frame.jpg"]);
      setDescription("");
      setPrice("890");
      setPriceIsStarting(false);
      setPriceOnRequest(false);
      setOccasionTags(["birthday"]);
      setLeadDays(2);
      setIsActive(true);
      setIsFeatured(false);
      setIsPastOrder(false);
      setSortOrder(10);
      setCustomFields([
        { id: uid("f-"), type: "text", label: "Names & Date", required: false },
      ]);
      setDefaultCost([]);
    }
  };

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (isCreating) {
      setSlug(
        val
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)+/g, "")
      );
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setImageUploading(true);
    try {
      const newImages: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const compressed = await compressImageFile(files[i], 1600, 0.8);
        newImages.push(compressed);
      }
      setImages((prev) => [...prev, ...newImages]);
    } catch {
      alert("Could not process images. LocalStorage might be near capacity.");
    } finally {
      setImageUploading(false);
      e.target.value = "";
    }
  };

  // Bulk add photos as draft references
  const handleBulkUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setBulkUploading(true);
    try {
      const drafts: DesignReference[] = [];
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        const compressed = await compressImageFile(f, 1400, 0.75);
        const rawName = f.name.replace(/\.[^/.]+$/, "").replace(/[-_]+/g, " ");
        const draftSlug = `draft-design-${uid("")}-${i}`;

        drafts.push({
          id: uid("ref-bulk-"),
          title: `Draft - ${rawName || `Design #${i + 1}`}`,
          slug: draftSlug,
          category: "Past work",
          images: [compressed],
          imageAlt: rawName,
          description: "Draft reference uploaded in bulk. Edit details and publish when ready.",
          price: 990,
          priceIsStarting: true,
          occasionTags: ["birthday"],
          customisableFields: [],
          leadDays: 3,
          isActive: false, // Inactive draft
          isFeatured: false,
          isPastOrder: true,
          sortOrder: 50,
          defaultCost: [],
        });
      }
      bulkAddReferences(drafts);
      alert(`Created ${drafts.length} draft design references. Review and edit them below.`);
    } catch {
      alert("Storage quota reached or file error. Please compress images or remove old items.");
    } finally {
      setBulkUploading(false);
      e.target.value = "";
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSlug = slugify(slug);
    if (!title.trim() || !cleanSlug) {
      alert("Please enter title and slug.");
      return;
    }

    const refObj: DesignReference = {
      id: editingRef ? editingRef.id : uid("ref-"),
      title: title.trim(),
      slug: cleanSlug,
      category: category.trim(),
      images: images.length > 0 ? images : ["/images/products/botanical-pressed-leaf-frame.jpg"],
      imageAlt: editingRef?.imageAlt ?? null,
      description: description.trim(),
      price: priceOnRequest ? null : Number(price || 0),
      priceIsStarting,
      occasionTags,
      customisableFields: customFields.map((f) => ({
        ...f,
        options: f.type === "select" ? (f.options?.filter((o) => o.trim()) ?? ["Option 1"]) : undefined,
      })),
      leadDays: Number(leadDays || 2),
      isActive,
      isFeatured,
      isPastOrder,
      sortOrder: Number(sortOrder || 10),
      defaultCost,
      createdAt: editingRef?.createdAt ?? new Date().toISOString(),
    };

    saveReference(refObj);
    setEditingRef(null);
    setIsCreating(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl text-brown">Design References</h1>
          <p className="text-[13px] text-muted">
            Manage public inspiration catalogue, custom fields, and default material cost templates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Bulk add */}
          <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-full border border-brown/20 bg-ivory px-4 py-2 text-[14px] font-medium text-brown hover:bg-cream transition">
            <Upload className="h-4 w-4" />
            {bulkUploading ? "Processing..." : "Bulk Add Photos"}
            <input type="file" multiple accept="image/*" onChange={handleBulkUpload} className="hidden" />
          </label>

          <Button onClick={() => openEditor()} className="rounded-full shadow-soft">
            <Plus className="h-4 w-4 mr-2" /> New Design
          </Button>
        </div>
      </div>

      {/* Editor Modal / Drawer */}
      {(isCreating || editingRef) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-3xl rounded-3xl bg-ivory border border-brown/15 p-6 sm:p-8 shadow-soft max-h-[92vh] overflow-y-auto">
            <h2 className="font-serif text-2xl text-brown">
              {isCreating ? "Create Design Reference" : `Edit Reference: ${editingRef?.title}`}
            </h2>

            <form onSubmit={handleSave} className="mt-6 space-y-6">
              {/* Basic Details */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label className="text-[13px]">Title *</Label>
                  <Input
                    required
                    value={title}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    placeholder="e.g. Vintage Pressed Botanical Frame"
                    className="bg-cream border-brown/15"
                  />
                </div>
                <div>
                  <Label className="text-[13px]">URL Slug *</Label>
                  <Input
                    required
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="e.g. vintage-pressed-botanical-frame"
                    className="bg-cream border-brown/15"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <Label className="text-[13px]">Category</Label>
                  <Select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="bg-cream border-brown/15 text-[13px]"
                  >
                    <option value="Frames">Frames</option>
                    <option value="Hampers">Hampers</option>
                    <option value="Bouquets">Bouquets</option>
                    <option value="Scroll letters">Scroll letters</option>
                    <option value="Boxes">Boxes</option>
                    <option value="Past work">Past work</option>
                  </Select>
                </div>
                <div>
                  <Label className="text-[13px]">Lead Time (Days)</Label>
                  <Input
                    type="number"
                    min={1}
                    value={leadDays}
                    onChange={(e) => setLeadDays(Number(e.target.value))}
                    className="bg-cream border-brown/15 text-[13px]"
                  />
                </div>
                <div>
                  <Label className="text-[13px]">Sort Order</Label>
                  <Input
                    type="number"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(Number(e.target.value))}
                    className="bg-cream border-brown/15 text-[13px]"
                  />
                </div>
              </div>

              {/* Pricing section */}
              <div className="rounded-2xl border border-brown/15 bg-cream/50 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-[13px] font-medium text-brown">Pricing</Label>
                  <label className="flex items-center gap-1.5 text-[13px] text-muted cursor-pointer">
                    <input
                      type="checkbox"
                      checked={priceOnRequest}
                      onChange={(e) => setPriceOnRequest(e.target.checked)}
                    />
                    Price on request (no online bag order)
                  </label>
                </div>

                {!priceOnRequest && (
                  <div className="grid gap-4 sm:grid-cols-2 items-center">
                    <div>
                      <Label className="text-[12px]">Base Price (₹)</Label>
                      <Input
                        type="number"
                        min={0}
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        className="bg-ivory border-brown/15"
                      />
                    </div>
                    <label className="flex items-center gap-2 text-[13px] text-brown cursor-pointer pt-4">
                      <input
                        type="checkbox"
                        checked={priceIsStarting}
                        onChange={(e) => setPriceIsStarting(e.target.checked)}
                      />
                      Show as &ldquo;From ₹X&rdquo; (Starting price)
                    </label>
                  </div>
                )}
              </div>

              {/* Description */}
              <div>
                <Label className="text-[13px]">Description</Label>
                <Textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the materials, technique, and what makes this piece special..."
                  className="bg-cream border-brown/15 text-[13px]"
                />
              </div>

              {/* Images section */}
              <div className="rounded-2xl border border-brown/15 bg-cream/50 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-[13px] font-medium text-brown">Images (First is cover)</Label>
                  <label className="cursor-pointer text-[12px] text-sage-dark hover:underline flex items-center gap-1">
                    <Upload className="h-3.5 w-3.5" />
                    {imageUploading ? "Compressing..." : "Add Image"}
                    <input type="file" multiple accept="image/*" onChange={handleImageUpload} className="hidden" />
                  </label>
                </div>

                <div className="flex flex-wrap gap-3">
                  {images.map((img, idx) => (
                    <div key={idx} className="relative h-20 w-20 rounded-xl overflow-hidden border border-brown/20 bg-ivory group">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={img} alt="" className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label="Remove image"
                        className="absolute right-1 top-1 rounded-full bg-black/70 p-1 text-white opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Customisable Fields Builder */}
              <div className="rounded-2xl border border-brown/15 bg-cream/50 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-[13px] font-medium text-brown">Customisation Fields</Label>
                    <p className="text-[11px] text-muted">Fields the customer fills in before ordering</p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setCustomFields((prev) => [
                        ...prev,
                        { id: uid("f-"), type: "text", label: "New Field", required: false },
                      ])
                    }
                    className="text-[12px]"
                  >
                    <Plus className="h-3 w-3 mr-1" /> Add Field
                  </Button>
                </div>

                {customFields.map((field, idx) => (
                  <div key={field.id} className="space-y-2 bg-ivory p-2.5 rounded-xl border border-brown/10 text-[13px]">
                    <div className="grid gap-2 sm:grid-cols-4 items-center">
                      <Input
                        placeholder="Label e.g. Name on frame"
                        value={field.label}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCustomFields((prev) => prev.map((f, i) => (i === idx ? { ...f, label: val } : f)));
                        }}
                        className="bg-cream text-[12px]"
                      />
                      <Select
                        value={field.type}
                        onChange={(e) => {
                          const nextType = e.target.value as CustomisableField["type"];
                          setCustomFields((prev) =>
                            prev.map((f, i) =>
                              i === idx
                                ? { ...f, type: nextType, options: nextType === "select" && !f.options ? ["Option 1", "Option 2"] : f.options }
                                : f
                            )
                          );
                        }}
                        className="bg-cream text-[12px]"
                      >
                        <option value="text">Text field</option>
                        <option value="select">Dropdown select</option>
                        <option value="photo">Photo upload</option>
                      </Select>
                      <label className="flex items-center gap-1.5 text-[12px] text-muted">
                        <input
                          type="checkbox"
                          checked={field.required}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setCustomFields((prev) => prev.map((f, i) => (i === idx ? { ...f, required: checked } : f)));
                          }}
                        />
                        Required
                      </label>
                      <button
                        type="button"
                        onClick={() => setCustomFields((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-muted hover:text-destructive text-right pr-2"
                        aria-label="Remove custom field"
                      >
                        <Trash2 className="h-4 w-4 inline" />
                      </button>
                    </div>
                    {field.type === "select" && (
                      <Input
                        placeholder="Comma-separated options, e.g. Ivory, Sage, Blush"
                        value={(field.options || []).join(", ")}
                        onChange={(e) => {
                          const opts = e.target.value.split(",").map((s) => s.trimStart());
                          setCustomFields((prev) => prev.map((f, i) => (i === idx ? { ...f, options: opts } : f)));
                        }}
                        className="bg-cream text-[12px]"
                      />
                    )}
                  </div>
                ))}
              </div>

              {/* Default Cost Lines (Auto added to orders) */}
              <div className="rounded-2xl border border-brown/15 bg-cream/50 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-[13px] font-medium text-brown">Default Material Cost Lines</Label>
                    <p className="text-[11px] text-muted">Auto-populated into order expenses when this design is ordered</p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setDefaultCost((prev) => [
                        ...prev,
                        { id: uid("c-"), categoryId: categories[0]?.id || "cat-flowers", description: "Standard materials", amount: 150, quantity: 1 },
                      ])
                    }
                    className="text-[12px]"
                  >
                    <Plus className="h-3 w-3 mr-1" /> Add Cost Line
                  </Button>
                </div>

                {defaultCost.map((cost, idx) => (
                  <div key={cost.id} className="grid gap-2 sm:grid-cols-4 items-center bg-ivory p-2.5 rounded-xl border border-brown/10 text-[13px]">
                    <Select
                      value={cost.categoryId}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDefaultCost((prev) => prev.map((c, i) => (i === idx ? { ...c, categoryId: val } : c)));
                      }}
                      className="bg-cream text-[12px]"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </Select>
                    <Input
                      placeholder="e.g. Frame moulding & glass"
                      value={cost.description}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDefaultCost((prev) => prev.map((c, i) => (i === idx ? { ...c, description: val } : c)));
                      }}
                      className="bg-cream text-[12px]"
                    />
                    <Input
                      type="number"
                      placeholder="Amount ₹"
                      value={cost.amount}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setDefaultCost((prev) => prev.map((c, i) => (i === idx ? { ...c, amount: val } : c)));
                      }}
                      className="bg-cream text-[12px]"
                    />
                    <button
                      type="button"
                      onClick={() => setDefaultCost((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-muted hover:text-destructive text-right pr-2"
                      aria-label="Remove cost line"
                    >
                      <Trash2 className="h-4 w-4 inline" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Toggles */}
              <div className="flex flex-wrap gap-6 pt-2">
                <label className="flex items-center gap-2 text-[14px] font-medium text-brown cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                  />
                  Active (Visible on public page)
                </label>
                <label className="flex items-center gap-2 text-[14px] font-medium text-brown cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPastOrder}
                    onChange={(e) => setIsPastOrder(e.target.checked)}
                  />
                  &ldquo;Made for a customer&rdquo; badge
                </label>
                <label className="flex items-center gap-2 text-[14px] font-medium text-brown cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                  />
                  Featured design
                </label>
              </div>

              {/* Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t border-brown/10">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setEditingRef(null);
                    setIsCreating(false);
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" size="lg" className="rounded-full px-8">
                  Save Reference
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Grid of References */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {references.map((ref) => {
          const cover = ref.images[0] || "/images/products/botanical-pressed-leaf-frame.jpg";
          return (
            <div
              key={ref.id}
              className="rounded-2xl bg-ivory border border-brown/15 overflow-hidden shadow-soft flex flex-col"
            >
              <div className="relative aspect-[4/3] bg-cream">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={cover} alt="" className="h-full w-full object-cover" />
                {!ref.isActive && (
                  <span className="absolute top-2 left-2 rounded-full bg-black/75 px-2.5 py-0.5 text-[11px] text-white">
                    Draft (Hidden)
                  </span>
                )}
                {ref.isPastOrder && (
                  <span className="absolute top-2 right-2 rounded-full bg-ivory/95 px-2 py-0.5 text-[11px] text-brown shadow-sm">
                    Client piece
                  </span>
                )}
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-[12px] text-muted">
                    <span>{ref.category}</span>
                    <span>Ready in {ref.leadDays}d</span>
                  </div>
                  <h3 className="font-serif text-lg text-brown mt-1 line-clamp-1">{ref.title}</h3>
                  <p className="mt-1 text-[14px] font-medium text-brown">
                    {ref.price !== null ? (
                      <span>{ref.priceIsStarting ? "From " : ""}{formatINR(ref.price)}</span>
                    ) : (
                      <span className="italic text-muted">Price on request</span>
                    )}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between pt-3 border-t border-brown/10 text-[13px]">
                  <button
                    onClick={() => openEditor(ref)}
                    className="inline-flex items-center gap-1 text-brown hover:text-sage-dark font-medium"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </button>

                  <button
                    onClick={() => {
                      if (confirm(`Delete reference "${ref.title}"?`)) {
                        deleteReference(ref.id);
                      }
                    }}
                    className="text-muted hover:text-destructive p-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
