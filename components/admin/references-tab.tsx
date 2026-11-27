"use client";

import { useState, useMemo } from "react";
import {
  Plus,
  Trash2,
  Edit2,
  Upload,
  Download,
  Image as ImageIcon,
  Check,
  X,
  Sparkles,
  Layers,
  ArrowUpDown,
  MoveUp,
  MoveDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  listReferences,
  saveReference,
  deleteReference,
  listExpenseCategories,
} from "@/lib/local-db";
import { formatINR } from "@/lib/utils";
import { createZipBlob } from "@/lib/zip";
import type {
  DesignReference,
  CustomisableField,
  DefaultCostLine,
  ExpenseCategory,
} from "@/types/references";
import type { Occasion } from "@/types";

const OCCASIONS: { value: Occasion; label: string }[] = [
  { value: "birthday", label: "Birthday" },
  { value: "anniversary", label: "Anniversary" },
  { value: "wedding", label: "Wedding" },
  { value: "baby", label: "Baby" },
  { value: "festival", label: "Festival" },
  { value: "corporate", label: "Corporate" },
];

export function ReferencesTab() {
  const [references, setReferences] = useState<DesignReference[]>(() => listReferences());
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [search, setSearch] = useState("");

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRef, setEditingRef] = useState<DesignReference | null>(null);

  // Bulk add modal
  const [bulkModalOpen, setBulkModalOpen] = useState(false);

  // Feedback
  const [msg, setMsg] = useState<string | null>(null);
  const showMsg = (text: string) => {
    setMsg(text);
    setTimeout(() => setMsg(null), 3000);
  };

  const refreshData = () => {
    setReferences(listReferences());
  };

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const r of references) set.add(r.category);
    return Array.from(set);
  }, [references]);

  // Filtered references
  const filtered = useMemo(() => {
    return references.filter((r) => {
      if (filterCategory !== "all" && r.category !== filterCategory) return false;
      if (filterStatus === "active" && !r.isActive) return false;
      if (filterStatus === "inactive" && r.isActive) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (!r.title.toLowerCase().includes(q) && !r.category.toLowerCase().includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [references, filterCategory, filterStatus, search]);

  const handleDelete = (id: string, title: string) => {
    if (confirm(`Delete reference "${title}"?`)) {
      deleteReference(id);
      refreshData();
      showMsg(`Reference "${title}" deleted`);
    }
  };

  // Export references for the website (JSON + ZIP archive)
  const handleExportZip = async () => {
    try {
      showMsg("Preparing references zip package...");
      const exportList = listReferences();
      const jsonContent = JSON.stringify(exportList, null, 2);

      // Create ZIP entries
      const entries = [
        {
          filename: "references.json",
          data: jsonContent,
        },
        {
          filename: "README-DEPLOY.txt",
          data: `Ivory Handmade - References Web Bundle
Generated: ${new Date().toISOString()}

INSTRUCTIONS TO PUBLISH:
1. Place references.json into your project's "public/data/references.json".
2. If you uploaded new images, ensure they are placed in "public/images/products/" with matching filenames.
3. Run "npm run build" to generate the static pages for each reference design.
`,
        },
      ];

      const blob = createZipBlob(entries);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ivory-references-bundle-${new Date().toISOString().slice(0, 10)}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showMsg("References ZIP package downloaded successfully");
    } catch (err) {
      alert("Failed to export references ZIP: " + err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Action Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl text-text">Design References & Ideas</h1>
          <p className="mt-1 text-sm text-text-muted">
            Manage your public design ideas catalogue, lead times, customisation fields and default costs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={handleExportZip} className="gap-2">
            <Download className="h-4 w-4" /> Export for Website (ZIP)
          </Button>

          <Button
            variant="outline"
            onClick={() => setBulkModalOpen(true)}
            className="gap-2"
          >
            <Layers className="h-4 w-4" /> Bulk Add Photos
          </Button>

          <Button
            onClick={() => {
              setEditingRef(null);
              setModalOpen(true);
            }}
            className="gap-2"
          >
            <Plus className="h-4 w-4" /> New Reference
          </Button>
        </div>
      </div>

      {msg && (
        <div className="rounded-xl bg-sage-soft border border-sage/30 p-3 text-sm text-sage font-medium animate-in fade-in">
          {msg}
        </div>
      )}

      {/* Filter Row */}
      <div className="card-soft flex flex-wrap items-center gap-3 p-4">
        <Input
          type="search"
          placeholder="Search reference designs..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs"
        />

        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="rounded-xl border border-border bg-surface px-3 py-2 text-sm text-text focus:border-sage focus:outline-none"
          aria-label="Filter by category"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="rounded-xl border border-border bg-surface px-3 py-2 text-sm text-text focus:border-sage focus:outline-none"
          aria-label="Filter by visibility"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active (Visible)</option>
          <option value="inactive">Inactive (Drafts)</option>
        </select>
      </div>

      {/* Grid of References */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filtered.map((ref) => (
          <div
            key={ref.id}
            className="card-soft flex flex-col overflow-hidden transition hover:shadow-card"
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-ivory">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={ref.images[0] || "/images/products/botanical-pressed-leaf-frame.jpg"}
                alt={ref.title}
                className="h-full w-full object-cover"
              />
              <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold shadow-sm border ${
                    ref.isActive
                      ? "bg-emerald-50 text-emerald-900 border-emerald-300"
                      : "bg-ivory text-text-muted border-border"
                  }`}
                >
                  {ref.isActive ? "Active" : "Draft"}
                </span>
                {ref.isPastOrder && (
                  <span className="rounded-full bg-surface/95 border border-border px-2 py-0.5 text-[11px] font-medium text-text shadow-sm">
                    Customer piece
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-1 flex-col p-4">
              <span className="text-[11px] font-medium uppercase tracking-wider text-text-muted">
                {ref.category}
              </span>
              <h2 className="mt-1 font-sans text-[16px] font-medium leading-snug text-text">
                {ref.title}
              </h2>

              <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-text-muted">
                {ref.description}
              </p>

              <div className="mt-auto flex items-baseline justify-between pt-4">
                <span className="font-sans text-base font-semibold text-text tabular-nums">
                  {ref.price === null ? (
                    <span className="text-sage text-sm font-medium">Price on request</span>
                  ) : (
                    <>
                      {ref.priceIsStarting && <span className="text-xs text-text-muted font-normal">From </span>}
                      {formatINR(ref.price)}
                    </>
                  )}
                </span>
                <span className="text-xs text-text-muted">{ref.leadDays}d lead</span>
              </div>

              <div className="mt-3 flex items-center justify-end gap-2 border-t border-border pt-3">
                <button
                  onClick={() => {
                    setEditingRef(ref);
                    setModalOpen(true);
                  }}
                  className="rounded-lg p-1.5 text-text-muted hover:bg-ivory hover:text-text transition"
                  title="Edit reference"
                >
                  <Edit2 className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDelete(ref.id, ref.title)}
                  className="rounded-lg p-1.5 text-text-muted hover:bg-rose-50 hover:text-destructive transition"
                  title="Delete reference"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Edit / New Reference Modal */}
      {modalOpen && (
        <ReferenceFormModal
          reference={editingRef}
          onClose={() => setModalOpen(false)}
          onSaved={() => {
            setModalOpen(false);
            refreshData();
            showMsg("Reference saved successfully");
          }}
        />
      )}

      {/* Bulk Add Photos Modal */}
      {bulkModalOpen && (
        <BulkAddModal
          onClose={() => setBulkModalOpen(false)}
          onSaved={() => {
            setBulkModalOpen(false);
            refreshData();
            showMsg("Draft references created from photos");
          }}
        />
      )}
    </div>
  );
}

// ── Reference Form Modal ─────────────────────────────────────────
function ReferenceFormModal({
  reference,
  onClose,
  onSaved,
}: {
  reference: DesignReference | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const expenseCats = listExpenseCategories();

  const [title, setTitle] = useState(reference?.title || "");
  const [slug, setSlug] = useState(reference?.slug || "");
  const [category, setCategory] = useState(reference?.category || "Frames");
  const [description, setDescription] = useState(reference?.description || "");
  const [priceType, setPriceType] = useState<"fixed" | "starting" | "request">(
    reference?.price === null ? "request" : reference?.priceIsStarting ? "starting" : "fixed"
  );
  const [price, setPrice] = useState(reference?.price || 1500);
  const [leadDays, setLeadDays] = useState(reference?.leadDays || 3);
  const [isActive, setIsActive] = useState(reference?.isActive ?? true);
  const [isFeatured, setIsFeatured] = useState(reference?.isFeatured ?? false);
  const [isPastOrder, setIsPastOrder] = useState(reference?.isPastOrder ?? false);
  const [occasionTags, setOccasionTags] = useState<Occasion[]>(reference?.occasionTags || []);
  const [images, setImages] = useState<string[]>(
    reference?.images && reference.images.length > 0
      ? reference.images
      : ["/images/products/botanical-pressed-leaf-frame.jpg"]
  );

  // Customisable fields builder
  const [customFields, setCustomFields] = useState<CustomisableField[]>(
    reference?.customisableFields || []
  );

  // Default cost lines
  const [defaultCost, setDefaultCost] = useState<DefaultCostLine[]>(
    reference?.defaultCost || []
  );

  // Auto slug generation from title
  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!reference) {
      setSlug(
        val
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
      );
    }
  };

  // Add custom field
  const addCustomField = () => {
    setCustomFields((prev) => [
      ...prev,
      {
        id: "f-" + Date.now().toString(36),
        name: "New Field",
        type: "text",
        required: true,
      },
    ]);
  };

  // Add cost line
  const addCostLine = () => {
    setDefaultCost((prev) => [
      ...prev,
      {
        id: "c-" + Date.now().toString(36),
        category: "Frame",
        description: "Frame moulding & mount",
        amount: 300,
        quantity: 1,
      },
    ]);
  };

  // Image upload
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const reader = new FileReader();
      reader.onload = (ev) => {
        const result = ev.target?.result as string;
        setImages((prev) => [...prev, result]);
      };
      reader.readAsDataURL(file);
    }
  };

  // Move image up/down
  const moveImage = (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= images.length) return;
    const copy = [...images];
    const temp = copy[index];
    copy[index] = copy[targetIndex];
    copy[targetIndex] = temp;
    setImages(copy);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalPrice = priceType === "request" ? null : Number(price);

    const updated: DesignReference = {
      id: reference?.id || "ref-" + Date.now().toString(36),
      title: title.trim(),
      slug: slug.trim(),
      category,
      images,
      description: description.trim(),
      price: finalPrice,
      priceIsStarting: priceType === "starting",
      occasionTags,
      customisableFields: customFields,
      leadDays: Number(leadDays) || 2,
      isActive,
      isFeatured,
      isPastOrder,
      sortOrder: reference?.sortOrder || 10,
      defaultCost,
    };

    saveReference(updated);
    onSaved();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-brown/70 p-4 backdrop-blur-sm overflow-y-auto">
      <div className="card-soft w-full max-w-3xl my-8 p-6 space-y-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-brown/10 pb-4">
          <h2 className="font-serif text-2xl text-brown">
            {reference ? `Edit Design: ${reference.title}` : "New Design Reference"}
          </h2>
          <button onClick={onClose} className="text-muted hover:text-brown">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Main Info */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>Design Title *</Label>
              <Input
                required
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
              />
            </div>
            <div>
              <Label>URL Slug *</Label>
              <Input
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
              />
            </div>
            <div>
              <Label>Category</Label>
              <Input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g. Frames, Hampers, Gifts"
              />
            </div>
            <div>
              <Label>Lead Days (Craft time)</Label>
              <Input
                type="number"
                min={1}
                value={leadDays}
                onChange={(e) => setLeadDays(Number(e.target.value))}
              />
            </div>
          </div>

          <div>
            <Label>Description</Label>
            <Textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe materials, craft technique and sentimental value..."
            />
          </div>

          {/* Pricing Config */}
          <div className="grid gap-4 sm:grid-cols-2 rounded-xl bg-cream p-4">
            <div>
              <Label>Pricing Mode</Label>
              <select
                value={priceType}
                onChange={(e) => setPriceType(e.target.value as any)}
                className="w-full rounded-xl border border-brown/20 bg-ivory p-2 text-sm text-brown"
              >
                <option value="fixed">Fixed Price</option>
                <option value="starting">Starting From (From ₹X)</option>
                <option value="request">Price on Request (Quote)</option>
              </select>
            </div>

            {priceType !== "request" && (
              <div>
                <Label>Price (₹)</Label>
                <Input
                  type="number"
                  min={1}
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value))}
                />
              </div>
            )}
          </div>

          {/* Images Section with Reordering */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-medium">Images (First is Cover)</Label>
              <label className="cursor-pointer text-xs text-sage-dark font-medium hover:underline">
                + Upload Images
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {images.map((img, idx) => (
                <div
                  key={idx}
                  className="relative aspect-[4/3] rounded-xl overflow-hidden border border-brown/20 bg-cream group"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img} alt="" className="h-full w-full object-cover" />
                  {idx === 0 && (
                    <span className="absolute left-1.5 top-1.5 rounded-full bg-sage-dark px-2 py-0.5 text-[10px] text-ivory">
                      Cover
                    </span>
                  )}
                  <div className="absolute inset-0 bg-brown/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-1.5">
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => moveImage(idx, "up")}
                        className="rounded p-1 bg-ivory/80 text-brown hover:bg-ivory"
                        title="Move left"
                      >
                        <MoveUp className="h-3.5 w-3.5 -rotate-90" />
                      </button>
                    )}
                    {idx < images.length - 1 && (
                      <button
                        type="button"
                        onClick={() => moveImage(idx, "down")}
                        className="rounded p-1 bg-ivory/80 text-brown hover:bg-ivory"
                        title="Move right"
                      >
                        <MoveDown className="h-3.5 w-3.5 -rotate-90" />
                      </button>
                    )}
                    {images.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                        className="rounded p-1 bg-rose-100 text-destructive hover:bg-rose-200"
                        title="Remove"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Toggles */}
          <div className="flex flex-wrap items-center gap-6 border-y border-brown/10 py-3 text-sm">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 rounded text-sage-dark"
              />
              <span>Active in public gallery</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="h-4 w-4 rounded text-sage-dark"
              />
              <span>Featured badge</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isPastOrder}
                onChange={(e) => setIsPastOrder(e.target.checked)}
                className="h-4 w-4 rounded text-sage-dark"
              />
              <span>Made for customers badge</span>
            </label>
          </div>

          {/* Customisable Fields Builder */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif text-lg text-brown">Customisation Fields</h3>
                <p className="text-xs text-muted">Customer inputs requested on the page</p>
              </div>
              <Button type="button" size="sm" variant="outline" onClick={addCustomField}>
                + Add Field
              </Button>
            </div>

            <div className="space-y-2">
              {customFields.map((f, i) => (
                <div key={f.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-cream p-2.5">
                  <Input
                    placeholder="Field name"
                    value={f.name}
                    onChange={(e) => {
                      const copy = [...customFields];
                      copy[i].name = e.target.value;
                      setCustomFields(copy);
                    }}
                    className="flex-1"
                  />
                  <select
                    value={f.type}
                    onChange={(e) => {
                      const copy = [...customFields];
                      copy[i].type = e.target.value as any;
                      setCustomFields(copy);
                    }}
                    className="rounded-xl border border-brown/20 bg-ivory p-2 text-xs text-brown"
                  >
                    <option value="text">Text Input</option>
                    <option value="photo">Photo Upload</option>
                    <option value="select">Dropdown</option>
                  </select>

                  <label className="flex items-center gap-1.5 text-xs text-brown px-2">
                    <input
                      type="checkbox"
                      checked={f.required}
                      onChange={(e) => {
                        const copy = [...customFields];
                        copy[i].required = e.target.checked;
                        setCustomFields(copy);
                      }}
                      className="rounded text-sage-dark"
                    />
                    Required
                  </label>

                  <button
                    type="button"
                    onClick={() => setCustomFields((prev) => prev.filter((_, idx) => idx !== i))}
                    className="p-1 text-muted hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Default Cost Lines */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif text-lg text-brown">Default Cost Lines</h3>
                <p className="text-xs text-muted">Auto-added to order expenses when sold</p>
              </div>
              <Button type="button" size="sm" variant="outline" onClick={addCostLine}>
                + Add Cost Row
              </Button>
            </div>

            <div className="space-y-2">
              {defaultCost.map((c, i) => (
                <div key={c.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-cream p-2.5">
                  <select
                    value={c.category}
                    onChange={(e) => {
                      const copy = [...defaultCost];
                      copy[i].category = e.target.value as ExpenseCategory;
                      setDefaultCost(copy);
                    }}
                    className="rounded-xl border border-brown/20 bg-ivory p-2 text-xs text-brown"
                  >
                    {expenseCats.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>

                  <Input
                    placeholder="Cost description"
                    value={c.description}
                    onChange={(e) => {
                      const copy = [...defaultCost];
                      copy[i].description = e.target.value;
                      setDefaultCost(copy);
                    }}
                    className="flex-1"
                  />

                  <Input
                    type="number"
                    placeholder="₹ Amount"
                    value={c.amount}
                    onChange={(e) => {
                      const copy = [...defaultCost];
                      copy[i].amount = Number(e.target.value);
                      setDefaultCost(copy);
                    }}
                    className="w-24"
                  />

                  <button
                    type="button"
                    onClick={() => setDefaultCost((prev) => prev.filter((_, idx) => idx !== i))}
                    className="p-1 text-muted hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-brown/10">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Save Design Reference</Button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Bulk Add Photos Modal ────────────────────────────────────────
function BulkAddModal({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: () => void;
}) {
  const [selectedPhotos, setSelectedPhotos] = useState<{ name: string; data: string }[]>([]);

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const reader = new FileReader();
      reader.onload = (ev) => {
        setSelectedPhotos((prev) => [
          ...prev,
          { name: file.name.replace(/\.[^/.]+$/, ""), data: ev.target?.result as string },
        ]);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCreateDrafts = () => {
    for (const photo of selectedPhotos) {
      const title = photo.name.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
      const slug = photo.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

      const draft: DesignReference = {
        id: "ref-" + Math.random().toString(36).slice(2, 9),
        title,
        slug: slug + "-" + Date.now().toString(36),
        category: "Frames",
        images: [photo.data],
        description: `Bespoke handcrafted piece inspired by ${title}.`,
        price: 1500,
        priceIsStarting: true,
        occasionTags: ["anniversary", "birthday"],
        leadDays: 3,
        isActive: false, // Draft per requirement
        isFeatured: false,
        isPastOrder: false,
        sortOrder: 20,
        customisableFields: [
          { id: "f-names", name: "Names / Inscription", type: "text", required: false },
        ],
      };

      saveReference(draft);
    }
    onSaved();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-brown/70 p-4 backdrop-blur-sm">
      <div className="card-soft w-full max-w-lg p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-brown/10 pb-3">
          <h3 className="font-serif text-xl text-brown">Bulk Add Designs from Photos</h3>
          <button onClick={onClose} className="text-muted hover:text-brown">
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="text-sm text-muted">
          Select multiple photos from your camera roll or computer. A draft reference will be created for each photo, ready for you to review and publish.
        </p>

        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-brown/20 p-8 hover:bg-cream transition">
          <Upload className="h-8 w-8 text-sage-dark" />
          <span className="font-medium text-sm text-brown">Select Photos</span>
          <span className="text-xs text-muted">JPG, PNG, WebP supported</span>
          <input
            type="file"
            multiple
            accept="image/*"
            onChange={handleFiles}
            className="hidden"
          />
        </label>

        {selectedPhotos.length > 0 && (
          <div className="space-y-2">
            <span className="text-xs font-medium text-brown">
              {selectedPhotos.length} photo(s) selected:
            </span>
            <div className="flex gap-2 overflow-x-auto pb-2">
              {selectedPhotos.map((p, i) => (
                <div key={i} className="h-16 w-16 shrink-0 rounded-xl overflow-hidden border border-brown/20">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.data} alt="" className="h-full w-full object-cover" />
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-end gap-3 pt-3">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={selectedPhotos.length === 0}
            onClick={handleCreateDrafts}
          >
            Create {selectedPhotos.length} Draft(s)
          </Button>
        </div>
      </div>
    </div>
  );
}
