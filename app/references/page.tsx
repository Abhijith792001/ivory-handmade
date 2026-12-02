import { Suspense } from "react";
import type { Metadata } from "next";
import { getReferences } from "@/lib/data";
import { ReferencesView } from "@/components/references/references-view";
import { IvoryLoader } from "@/components/brand/loader";

export const metadata: Metadata = {
  title: "Design Ideas & References",
  description: "Browse bespoke reference designs created at the Ivory studio. Pick a design, customise details, and order directly or enquire on WhatsApp.",
};

export const revalidate = 3600;

export default async function ReferencesPage() {
  const initialReferences = await getReferences();
  return (
    <Suspense fallback={<IvoryLoader className="py-24" compact />}>
      <ReferencesView initialReferences={initialReferences} />
    </Suspense>
  );
}
