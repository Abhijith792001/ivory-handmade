import { SAMPLE_REFERENCES } from "./local-db";
import type { DesignReference } from "@/types/references";

/** Fetches references statically or from fallback */
export async function getPublicReferences(): Promise<DesignReference[]> {
  try {
    // In Node / Next.js server environment:
    const fs = await import("fs/promises");
    const path = await import("path");
    const filePath = path.join(process.cwd(), "public", "data", "references.json");
    const data = await fs.readFile(filePath, "utf-8");
    const parsed = JSON.parse(data);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // Fallback to in-memory sample references
  }
  return SAMPLE_REFERENCES;
}

export async function getPublicReferenceBySlug(slug: string): Promise<DesignReference | null> {
  const refs = await getPublicReferences();
  return refs.find((r) => r.slug === slug) ?? null;
}
