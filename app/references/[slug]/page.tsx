import type { Metadata } from "next";
import { getReference, getReferences } from "@/lib/data";
import { ReferenceDetailView } from "@/components/references/reference-detail-view";

interface Props {
  params: { slug: string };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const ref = await getReference(params.slug);
  if (!ref) return { title: "Design Reference Not Found" };
  return {
    title: `${ref.title} · Design Ideas`,
    description: ref.description,
    openGraph: {
      title: ref.title,
      description: ref.description,
      images: ref.images.length > 0 ? [ref.images[0]] : undefined,
    },
  };
}

export async function generateStaticParams() {
  const all = await getReferences();
  return all.map((r) => ({ slug: r.slug }));
}

export const revalidate = 3600;

export default async function ReferenceDetailPage({ params }: Props) {
  const initialRef = await getReference(params.slug);
  const allRefs = await getReferences();
  const activeOthers = allRefs.filter((r) => r.isActive && r.slug !== params.slug);
  const sameCategory = activeOthers.filter((r) => r.category === initialRef?.category);
  const otherActive = activeOthers.filter((r) => r.category !== initialRef?.category);
  const similar = [...sameCategory, ...otherActive].slice(0, 4);

  return <ReferenceDetailView initialRef={initialRef} slug={params.slug} initialSimilar={similar} />;
}
