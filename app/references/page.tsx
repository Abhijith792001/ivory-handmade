import { Suspense } from "react";
import type { Metadata } from "next";
import { ReferencesBrowser } from "@/components/references/references-browser";
import { IvoryLoader } from "@/components/brand/loader";
import { getPublicReferences } from "@/lib/references";
import { FlowerSprig } from "@/components/brand/botanical";

export const metadata: Metadata = {
  title: "Design Ideas & Bespoke References | Ivory Handmade",
  description:
    "Explore our archive of bespoke handcrafted frames, gift hampers and custom keepsakes made with love in Kerala. Browse design ideas and order your custom design.",
};

export default async function ReferencesPage() {
  const references = await getPublicReferences();

  return (
    <div className="relative py-12 sm:py-16">
      <FlowerSprig className="pointer-events-none absolute -right-8 top-12 h-64 w-40 rotate-12 opacity-25" />
      <div className="container">
        {/* Page Header */}
        <div className="max-w-2xl">
          <p className="label text-sage-dark">Design Archive</p>
          <h1 className="mt-2 font-serif text-4xl text-brown sm:text-5xl lg:text-6xl">
            Design Ideas & References
          </h1>
          <p className="mt-4 text-base leading-relaxed text-ink sm:text-lg">
            A curated gallery of past custom commissions, bespoke framing designs and special gifts crafted in our Kerala studio. Choose an existing idea, customise details or ask us to adapt it for you.
          </p>
        </div>

        {/* References Browser Component */}
        <div className="mt-10">
          <Suspense fallback={<IvoryLoader className="py-24" compact />}>
            <ReferencesBrowser initialReferences={references} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
