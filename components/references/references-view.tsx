"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, Sparkles, ArrowRight, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useHydrated } from "@/lib/hooks";
import { formatINR } from "@/lib/utils";
import type { DesignReference } from "@/types";
import { useLocalStore } from "@/store/local-store";

const CATEGORIES = ["All", "Frames", "Hampers", "Bouquets", "Scroll letters", "Boxes", "Past work"];
const OCCASIONS = ["All", "birthday", "anniversary", "wedding", "baby", "festival", "corporate"];

export function ReferencesView({ initialReferences }: { initialReferences: DesignReference[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const hydrated = useHydrated();
  const localRefs = useLocalStore((s) => s.references);

  // Merge initial with localStorage after hydration (localStorage takes precedence in this browser)
  const allReferences = useMemo(() => {
    if (!hydrated || !localRefs || localRefs.length === 0) return initialReferences;
    const map = new Map<string, DesignReference>();
    for (const r of initialReferences) {
      map.set(r.id, r);
    }
    for (const r of localRefs) {
      map.set(r.id, r); // overrides or adds
    }
    return Array.from(map.values()).sort((a, b) => a.sortOrder - b.sortOrder);
  }, [hydrated, initialReferences, localRefs]);

  const categoryQuery = searchParams.get("category") || "All";
  const occasionQuery = searchParams.get("occasion") || "All";
  const searchQuery = searchParams.get("q") || "";
  const pastOrderOnly = searchParams.get("past") === "1";
  const priceMax = searchParams.get("maxPrice") ? Number(searchParams.get("maxPrice")) : null;

  const [searchInput, setSearchInput] = useState(searchQuery);
  const [displayCount, setDisplayCount] = useState(24);

  useEffect(() => {
    setSearchInput(searchQuery);
  }, [searchQuery]);

  const updateFilters = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (!v || v === "All" || v === "false") {
        params.delete(k);
      } else {
        params.set(k, v);
      }
    }
    const qs = params.toString();
    router.replace(qs ? `/references?${qs}` : "/references", { scroll: false });
  };

  const filtered = useMemo(() => {
    return allReferences.filter((ref) => {
      if (!ref.isActive) return false;
      if (categoryQuery !== "All" && ref.category.toLowerCase() !== categoryQuery.toLowerCase()) {
        return false;
      }
      if (occasionQuery !== "All" && !ref.occasionTags?.includes(occasionQuery as any)) {
        return false;
      }
      if (pastOrderOnly && !ref.isPastOrder) {
        return false;
      }
      if (priceMax !== null && ref.price !== null && ref.price > priceMax) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = ref.title.toLowerCase().includes(q);
        const matchDesc = ref.description.toLowerCase().includes(q);
        const matchTag = ref.occasionTags?.some((t) => t.toLowerCase().includes(q));
        if (!matchTitle && !matchDesc && !matchTag) return false;
      }
      return true;
    });
  }, [allReferences, categoryQuery, occasionQuery, pastOrderOnly, priceMax, searchQuery]);

  const visibleList = filtered.slice(0, displayCount);

  return (
    <div className="container py-12 md:py-16">
      {/* Hero Header */}
      <div className="mx-auto max-w-3xl text-center">
        <span className="label text-sage-dark tracking-widest uppercase">Ivory Studio Inspiration</span>
        <h1 className="mt-2 font-serif text-4xl sm:text-5xl text-brown">Design Ideas & References</h1>
        <p className="mt-4 text-[17px] text-ink leading-relaxed">
          Explore past commissions, client favourites, and handcrafted designs. Choose any design, add your personalisation, or ask us to adapt it with your custom ideas.
        </p>
      </div>

      {/* Filter Toolbar */}
      <div className="mt-12 space-y-6">
        {/* Search & Toggles */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateFilters({ q: searchInput.trim() || null });
            }}
            className="relative flex-1 max-w-md"
          >
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
            <Input
              type="text"
              placeholder="Search designs, flowers, frames, tags..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="pl-10 pr-4 bg-ivory border-brown/15 rounded-full"
            />
          </form>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => updateFilters({ past: pastOrderOnly ? null : "1" })}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-[14px] font-medium border transition ${
                pastOrderOnly
                  ? "bg-sage-dark text-ivory border-sage-dark shadow-sm"
                  : "bg-ivory/80 text-brown border-brown/15 hover:bg-cream"
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${pastOrderOnly ? "fill-ivory" : ""}`} />
              Made for customers
            </button>
          </div>
        </div>

        {/* Categories Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          <span className="text-[13px] uppercase tracking-wider text-muted mr-1 shrink-0">Category:</span>
          {CATEGORIES.map((cat) => {
            const isSelected = categoryQuery === cat || (cat === "All" && !searchParams.get("category"));
            return (
              <button
                key={cat}
                onClick={() => updateFilters({ category: cat === "All" ? null : cat })}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-[13px] font-medium transition ${
                  isSelected
                    ? "bg-brown text-ivory shadow-soft"
                    : "bg-ivory border border-brown/10 text-ink hover:bg-cream"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Occasion Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          <span className="text-[13px] uppercase tracking-wider text-muted mr-1 shrink-0">Occasion:</span>
          {OCCASIONS.map((occ) => {
            const isSelected = occasionQuery === occ || (occ === "All" && !searchParams.get("occasion"));
            return (
              <button
                key={occ}
                onClick={() => updateFilters({ occasion: occ === "All" ? null : occ })}
                className={`shrink-0 capitalize px-3 py-1 rounded-full text-[12px] transition ${
                  isSelected
                    ? "bg-sage-dark text-ivory"
                    : "bg-beige/40 text-brown hover:bg-beige/70"
                }`}
              >
                {occ}
              </button>
            );
          })}
        </div>
      </div>

      {/* Grid count & empty state */}
      <div className="mt-8 flex items-center justify-between text-[14px] text-muted border-t border-brown/10 pt-4">
        <span>Showing {visibleList.length} of {filtered.length} designs</span>
        {(categoryQuery !== "All" || occasionQuery !== "All" || searchQuery || pastOrderOnly) && (
          <button
            onClick={() => router.replace("/references")}
            className="text-brown hover:underline text-[13px]"
          >
            Clear all filters
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="py-24 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-sage-dark opacity-60" />
          <h3 className="mt-4 font-serif text-2xl text-brown">No design references matched</h3>
          <p className="mt-2 text-ink">Try adjusting your filters or search keywords.</p>
          <Button
            variant="outline"
            className="mt-6"
            onClick={() => {
              setSearchInput("");
              router.replace("/references");
            }}
          >
            Reset filters
          </Button>
        </div>
      ) : (
        /* Pinterest / Masonry style columns */
        <div className="mt-8 columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-6 space-y-6">
          {visibleList.map((ref) => {
            const cover = ref.images[0] || "/images/products/botanical-pressed-leaf-frame.jpg";
            return (
              <div
                key={ref.id}
                className="break-inside-avoid group relative rounded-2xl bg-ivory border border-brown/10 overflow-hidden shadow-soft hover:shadow-lift transition duration-300"
              >
                <Link href={`/references/${ref.slug}`} className="block relative overflow-hidden bg-cream">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={cover}
                    alt={ref.imageAlt || ref.title}
                    loading="lazy"
                    className="w-full object-cover group-hover:scale-[1.03] transition duration-500 ease-out"
                  />
                  {ref.isPastOrder && (
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-ivory/95 backdrop-blur-md px-2.5 py-1 text-[11px] font-medium tracking-wide text-brown shadow-sm">
                      <Heart className="h-3 w-3 fill-sage-dark text-sage-dark" /> Made for a customer
                    </span>
                  )}
                  {ref.leadDays > 0 && (
                    <span className="absolute bottom-3 right-3 rounded-md bg-brown/80 backdrop-blur-sm px-2 py-0.5 text-[11px] font-sans text-ivory">
                      Ready in {ref.leadDays}d
                    </span>
                  )}
                </Link>

                <div className="p-4 sm:p-5">
                  <div className="flex items-center gap-2 text-[12px] text-muted uppercase tracking-wider">
                    <span>{ref.category}</span>
                  </div>

                  <Link href={`/references/${ref.slug}`}>
                    <h2 className="mt-1 font-serif text-xl text-brown leading-snug group-hover:text-sage-dark transition">
                      {ref.title}
                    </h2>
                  </Link>

                  <p className="mt-2 line-clamp-2 text-[13px] text-ink leading-relaxed">
                    {ref.description}
                  </p>

                  <div className="mt-4 flex items-center justify-between pt-3 border-t border-brown/10">
                    <div className="text-[15px] font-medium text-brown">
                      {ref.price !== null ? (
                        <span>
                          {ref.priceIsStarting ? "From " : ""}
                          <span className="text-lg font-serif">{formatINR(ref.price)}</span>
                        </span>
                      ) : (
                        <span className="text-[13px] text-sage-dark italic">Price on request</span>
                      )}
                    </div>
                    <Link
                      href={`/references/${ref.slug}`}
                      className="inline-flex items-center gap-1 text-[13px] font-medium text-sage-dark hover:text-brown transition"
                    >
                      View <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>

                  {ref.occasionTags && ref.occasionTags.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5 pt-1">
                      {ref.occasionTags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="capitalize rounded-full bg-beige/30 px-2 py-0.5 text-[11px] text-brown/80"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Load more button */}
      {filtered.length > displayCount && (
        <div className="mt-12 text-center">
          <Button
            variant="outline"
            size="lg"
            onClick={() => setDisplayCount((prev) => prev + 24)}
            className="rounded-full px-8"
          >
            Load more designs
          </Button>
        </div>
      )}
    </div>
  );
}
