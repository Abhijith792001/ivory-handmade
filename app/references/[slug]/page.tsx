import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReferenceDetail } from "@/components/references/reference-detail";
import { getPublicReferences, getPublicReferenceBySlug } from "@/lib/references";

interface ReferencePageProps {
  params: { slug: string };
}

export async function generateStaticParams() {
  const references = await getPublicReferences();
  return references.map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: ReferencePageProps): Promise<Metadata> {
  const ref = await getPublicReferenceBySlug(params.slug);
  if (!ref) return { title: "Design Idea Not Found | Ivory Handmade" };

  return {
    title: `${ref.title} | Bespoke Design Ideas | Ivory Handmade`,
    description: ref.description,
    openGraph: {
      title: `${ref.title} | Ivory Handmade`,
      description: ref.description,
      images: ref.images[0] ? [{ url: ref.images[0] }] : undefined,
    },
  };
}

export default async function ReferenceSlugPage({ params }: ReferencePageProps) {
  const [reference, allReferences] = await Promise.all([
    getPublicReferenceBySlug(params.slug),
    getPublicReferences(),
  ]);

  if (!reference) {
    notFound();
  }

  // Find similar references in same category or matching occasions
  const similar = allReferences.filter(
    (r) =>
      r.id !== reference.id &&
      (r.category === reference.category ||
        r.occasionTags?.some((o) => reference.occasionTags?.includes(o)))
  );

  return <ReferenceDetail reference={reference} similar={similar} />;
}
