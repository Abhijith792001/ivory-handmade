"use client";

import { useMemo, useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Sparkles, X, ArrowUpRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Price } from "@/components/ui/price";
import { SmartImage } from "@/components/ui/smart-image";
import { listReferences } from "@/lib/local-db";
import { cn, formatINR } from "@/lib/utils";
import type { DesignReference } from "@/types/references";

interface ReferencesBrowserProps {
  initialReferences: DesignReference[];
}

const CATEGORIES = ["All", "Frames", "Hampers", "Gifts"];
const OCCASIONS = [
  { value: "all", label: "All Occasions" },
  { value: "birthday", label: "Birthday" },
  { value: "anniversary", label: "Anniversary" },
  { value: "wedding", label: "Wedding" },
  { value: "baby", label: "Baby" },
  { value: "festival", label: "Festival" },
  { value: "corporate", label: "Corporate" },
];

const PRICE_RANGES = [
  { value: "all", label: "All Prices" },
  { value: "under-1500", label: "Under ₹1,500" },
  { value: "1500-2500", label: "₹1,500 – ₹2,500" },
  { value: "above-2500", label: "Above ₹2,500" },
  { value: "on-request", label: "Price on request" },
];

const PAGE_SIZE = 24;

export function ReferencesBrowser({ initialReferences }: ReferencesBrowserProps) {
  return (
    <Suspense fallback={<div className="min-h-[400px] animate-pulse bg-ivory rounded-3xl" />}>
      <BrowserContent initialReferences={initialReferences} />
    </Suspense>
  );
}

function BrowserContent({ initialReferences }: ReferencesBrowserProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [references, setReferences] = useState<DesignReference[]>(initialReferences);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    try {
      const local = listReferences();
      if (local && local.length > 0) {
        const map = new Map<string, DesignReference>();
        for (const item of initialReferences) map.set(item.id, item);
        for (const item of local) map.set(item.id, item);
        setReferences(Array.from(map.values()).filter((r) => r.isActive !== false));
      }
    } catch {
      // Use initial references
    }
  }, [initialReferences]);

  const activeCategory = searchParams.get("category") || "All";
  const activeOccasion = searchParams.get("occasion") || "all";
  const activePrice = searchParams.get("price") || "all";
  const madeForCustomers = searchParams.get("customer") === "true";
  const searchQuery = searchParams.get("q") || "";

  const updateFilter = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === "all" || value === "All" || value === "" || value === "false") {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    }
    router.replace(`/references?${params.toString()}`, { scroll: false });
  };

  const filtered = useMemo(() => {
    return references.filter((item) => {
      if (activeCategory !== "All" && item.category.toLowerCase() !== activeCategory.toLowerCase()) {
        return false;
      }

      if (activeOccasion !== "all") {
        if (!item.occasionTags || !item.occasionTags.includes(activeOccasion as any)) {
          return false;
        }
      }

      if (activePrice === "under-1500") {
        if (item.price === null || item.price >= 1500) return false;
      } else if (activePrice === "1500-2500") {
        if (item.price === null || item.price < 1500 || item.price > 2500) return false;
      } else if (activePrice === "above-2500") {
        if (item.price === null || item.price <= 2500) return false;
      } else if (activePrice === "on-request") {
        if (item.price !== null) return false;
      }

      if (madeForCustomers && !item.isPastOrder) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const inTitle = item.title.toLowerCase().includes(q);
        const inDesc = item.description.toLowerCase().includes(q);
        const inCat = item.category.toLowerCase().includes(q);
        if (!inTitle && !inDesc && !inCat) return false;
      }

      return true;
    });
  }, [references, activeCategory, activeOccasion, activePrice, madeForCustomers, searchQuery]);

  const paged = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;

  return (
    <div className="space-y-8">
      {/* Search and Filters Bar: Filter panel ivory, search input white */}
      <div className="rounded-3xl bg-ivory border border-border p-5 sm:p-6 shadow-card space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Search Box: input white */}
          <div className="relative flex-1 sm:max-w-md">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
            <Input
              type="search"
              placeholder="Search design ideas, themes or gifts..."
              value={searchQuery}
              onChange={(e) => updateFilter({ q: e.target.value })}
              className="bg-surface pl-10"
            />
            {searchQuery && (
              <button
                onClick={() => updateFilter({ q: null })}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Made for Customers Toggle */}
          <label className="flex cursor-pointer items-center gap-2.5 font-sans text-[14px] font-medium text-text">
            <input
              type="checkbox"
              checked={madeForCustomers}
              onChange={(e) => updateFilter({ customer: e.target.checked ? "true" : "false" })}
              className="h-4 w-4 rounded border-border text-sage focus:ring-sage"
            />
            <span>Made for customers only</span>
          </label>
        </div>

        {/* Filter Chips: active chip sage with white text; inactive chips white with border and --text */}
        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-border/80">
          {/* Category tabs */}
          <div className="flex flex-wrap gap-1.5 border-r border-border pr-3">
            {CATEGORIES.map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => updateFilter({ category: cat === "All" ? null : cat })}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 font-sans text-[13px] font-medium transition",
                    active
                      ? "bg-sage text-on-sage shadow-xs"
                      : "bg-surface border border-border text-text hover:bg-ivory-deep"
                  )}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Occasion select */}
          <select
            value={activeOccasion}
            onChange={(e) => updateFilter({ occasion: e.target.value })}
            className="rounded-full border border-border bg-surface px-3.5 py-1.5 font-sans text-[13px] font-medium text-text focus:border-sage focus:outline-none"
            aria-label="Filter by occasion"
          >
            {OCCASIONS.map((occ) => (
              <option key={occ.value} value={occ.value}>
                {occ.label}
              </option>
            ))}
          </select>

          {/* Price Range select */}
          <select
            value={activePrice}
            onChange={(e) => updateFilter({ price: e.target.value })}
            className="rounded-full border border-border bg-surface px-3.5 py-1.5 font-sans text-[13px] font-medium text-text focus:border-sage focus:outline-none"
            aria-label="Filter by price range"
          >
            {PRICE_RANGES.map((pr) => (
              <option key={pr.value} value={pr.value}>
                {pr.label}
              </option>
            ))}
          </select>

          {/* Clear Filters (if any active) */}
          {(activeCategory !== "All" ||
            activeOccasion !== "all" ||
            activePrice !== "all" ||
            madeForCustomers ||
            searchQuery) && (
            <button
              onClick={() => router.replace("/references", { scroll: false })}
              className="font-sans text-[13px] font-medium text-text-muted underline hover:text-text ml-auto"
            >
              Reset all
            </button>
          )}
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between text-[14px] text-text-muted">
        <p>
          Showing <span className="font-semibold text-text [font-variant-numeric:lining-nums_tabular-nums]">{paged.length}</span> of{" "}
          <span className="font-semibold text-text [font-variant-numeric:lining-nums_tabular-nums]">{filtered.length}</span> designs
        </p>
      </div>

      {/* Masonry / Grid */}
      {filtered.length === 0 ? (
        <div className="card-soft py-16 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-sage/60" />
          <h3 className="mt-3 font-serif text-2xl text-text">No designs found</h3>
          <p className="mt-1 text-[15px] text-text-muted">Try adjusting your filters or search keywords.</p>
          <Button
            variant="outline"
            onClick={() => router.replace("/references", { scroll: false })}
            className="mt-6"
          >
            Clear all filters
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {paged.map((item, idx) => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.35, delay: Math.min(idx * 0.04, 0.4) }}
              >
                <Link
                  href={`/references/${item.slug}`}
                  className="group flex h-full flex-col overflow-hidden rounded-3xl bg-surface border border-border shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-sage hover:shadow-lift"
                >
                  {/* Image Cover */}
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-ivory">
                    <SmartImage
                      src={item.images[0]}
                      alt={item.imageAlt || item.title}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />

                    {/* Top Badges */}
                    <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                      {item.isPastOrder && (
                        <span className="rounded-full bg-surface/95 border border-border px-2.5 py-0.5 font-sans text-[11px] font-medium tracking-wide text-text shadow-xs backdrop-blur-sm">
                          Made for customer
                        </span>
                      )}
                      {item.isFeatured && (
                        <span className="rounded-full bg-terracotta px-2.5 py-0.5 font-sans text-[11px] font-medium tracking-wide text-white shadow-xs">
                          Featured
                        </span>
                      )}
                    </div>

                    <div className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-surface/95 border border-border text-text opacity-0 shadow-xs backdrop-blur-sm transition-opacity group-hover:opacity-100">
                      <ArrowUpRight className="h-4 w-4" />
                    </div>
                  </div>

                  {/* Body Details */}
                  <div className="flex flex-1 flex-col p-4 sm:p-5">
                    <div className="flex items-center gap-2 eyebrow">
                      <span>{item.category}</span>
                      {item.occasionTags && item.occasionTags.length > 0 && (
                        <>
                          <span>·</span>
                          <span className="capitalize">{item.occasionTags[0]}</span>
                        </>
                      )}
                    </div>

                    {/* Product name: Jost 500 16-17px */}
                    <h3 className="mt-1.5 font-sans font-medium text-[16px] sm:text-[17px] leading-snug text-text transition-colors group-hover:text-sage">
                      {item.title}
                    </h3>

                    <p className="mt-2 line-clamp-2 font-sans text-[14px] leading-relaxed text-text-muted">
                      {item.description}
                    </p>

                    <div className="mt-auto flex items-center justify-between pt-4 border-t border-border/60">
                      <div>
                        {item.price === null ? (
                          <span className="font-sans text-[14px] font-medium text-sage">
                            Price on request
                          </span>
                        ) : (
                          <Price value={item.price} from={item.priceIsStarting} size="sm" />
                        )}
                      </div>

                      <span className="font-sans text-[12px] text-text-muted [font-variant-numeric:lining-nums_tabular-nums]">
                        Ready in {item.leadDays}d
                      </span>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Load More Button */}
      {hasMore && (
        <div className="mt-12 text-center">
          <Button
            variant="outline"
            size="lg"
            onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
            className="rounded-full px-8"
          >
            Load more designs
          </Button>
        </div>
      )}
    </div>
  );
}
