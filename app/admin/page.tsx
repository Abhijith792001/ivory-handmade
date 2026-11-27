import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminApp } from "@/components/admin/admin-app";

export const metadata: Metadata = { title: "Studio dashboard", robots: { index: false, follow: false } };

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-screen place-items-center bg-cream">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-sage-dark border-t-transparent" />
        </div>
      }
    >
      <AdminApp />
    </Suspense>
  );
}
