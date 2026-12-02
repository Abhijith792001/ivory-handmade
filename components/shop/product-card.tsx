import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { SmartImage } from "@/components/ui/smart-image";
import { Price } from "@/components/ui/price";
import type { Category, Product } from "@/types";

export function ProductCard({ product, category, priority = false }: { product: Product; category?: Category; priority?: boolean }) {
  const onSale = product.compare_at_price && product.compare_at_price > product.price;
  return (
    <Link href={`/product/${product.slug}`} className="group block rounded-3xl focus-visible:outline-offset-4">
      {/* Fixed 4:5 box + SmartImage with WebP srcset: space is reserved before the photo loads (no layout shift). */}
      <div className="hover-lift relative aspect-[4/5] overflow-hidden rounded-3xl bg-surface border border-border shadow-card">
        <SmartImage
          src={product.images[0]}
          alt={product.image_alt || product.name}
          fill
          priority={priority}
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {product.is_bestseller && <Badge className="bg-sage text-on-sage border-0">Bestseller</Badge>}
          {onSale && <Badge className="bg-terracotta text-white border-0">Sale</Badge>}
        </div>
        {product.stock <= 0 && (
          <div className="absolute inset-0 grid place-items-center bg-surface/75 backdrop-blur-[1px]">
            <Badge className="bg-surface text-text border border-border">Sold out</Badge>
          </div>
        )}
      </div>
      <div className="px-1 pt-3.5">
        {category && <p className="eyebrow text-text-muted">{category.name}</p>}
        <h3 className="mt-1 font-sans font-medium text-[16px] sm:text-[17px] leading-snug text-text transition group-hover:text-sage">
          {product.name}
        </h3>
        <div className="mt-1">
          <Price value={product.price} compareAt={product.compare_at_price} size="md" />
        </div>
      </div>
    </Link>
  );
}
