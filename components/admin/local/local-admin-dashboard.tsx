"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { LayoutDashboard, ShoppingBag, Receipt, Sparkles, Settings, LogOut, ExternalLink, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/brand/logo";
import { cn } from "@/lib/utils";
import { AdminPinLock } from "./admin-pin-lock";
import { LocalDashboardPanel } from "./local-dashboard-panel";
import { LocalOrdersPanel } from "./local-orders-panel";
import { LocalExpensesPanel } from "./local-expenses-panel";
import { LocalReferencesPanel } from "./local-references-panel";
import { LocalSettingsPanel } from "./local-settings-panel";

const localTabs = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "orders", label: "Orders", icon: ShoppingBag },
  { key: "expenses", label: "Expenses", icon: Receipt },
  { key: "references", label: "References", icon: Sparkles },
  { key: "settings", label: "Settings", icon: Settings },
] as const;

type LocalTabKey = (typeof localTabs)[number]["key"];

export function LocalAdminDashboard() {
  const [unlocked, setUnlocked] = useState(false);
  const [activeTab, setActiveTab] = useState<LocalTabKey>("dashboard");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (sessionStorage.getItem("ivory-admin-unlocked") === "1") {
      setUnlocked(true);
    }
  }, []);

  const handleLock = () => {
    sessionStorage.removeItem("ivory-admin-unlocked");
    setUnlocked(false);
  };

  if (!mounted) return null;

  if (!unlocked) {
    return <AdminPinLock onUnlock={() => setUnlocked(true)} />;
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[250px_1fr] bg-ivory">
      {/* Sidebar */}
      <aside className="paper border-b border-brown/10 p-4 lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r lg:p-6 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between lg:block">
            <Link href="/" aria-label="View site">
              <BrandLogo className="h-10 w-auto" />
            </Link>
            <div className="mt-2 hidden lg:flex items-center gap-1.5 text-[11px] font-medium text-sage-dark bg-sage-50 px-2.5 py-1 rounded-full w-fit">
              <ShieldCheck className="h-3 w-3" /> Local Studio Admin
            </div>
          </div>

          <nav className="mt-6 flex gap-1 overflow-x-auto scrollbar-none lg:flex-col" aria-label="Admin Navigation">
            {localTabs.map((t) => {
              const Icon = t.icon;
              const isActive = activeTab === t.key;
              return (
                <button
                  key={t.key}
                  onClick={() => setActiveTab(t.key)}
                  className={cn(
                    "flex shrink-0 items-center gap-3 rounded-xl px-3.5 py-2.5 text-[15px] transition font-medium",
                    isActive
                      ? "bg-ivory text-brown shadow-soft"
                      : "text-ink hover:bg-ivory/60"
                  )}
                >
                  <Icon className={cn("h-4 w-4", isActive ? "text-sage-dark" : "text-muted")} />
                  {t.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer info in sidebar */}
        <div className="mt-8 border-t border-brown/10 pt-4 hidden lg:block text-[12px] text-muted space-y-2">
          <Link href="/" target="_blank" className="flex items-center gap-1.5 text-brown hover:text-sage-dark transition">
            <ExternalLink className="h-3.5 w-3.5" /> View live website
          </Link>
          <button
            onClick={handleLock}
            className="flex items-center gap-1.5 text-brown hover:text-destructive transition pt-1"
          >
            <LogOut className="h-3.5 w-3.5" /> Lock admin
          </button>
          <p className="pt-2 text-[11px] text-muted/80 leading-normal">
            Local mode: data is saved only in this browser.
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="min-w-0 p-4 sm:p-8 max-w-7xl">
        {activeTab === "dashboard" && <LocalDashboardPanel />}
        {activeTab === "orders" && <LocalOrdersPanel />}
        {activeTab === "expenses" && <LocalExpensesPanel />}
        {activeTab === "references" && <LocalReferencesPanel />}
        {activeTab === "settings" && <LocalSettingsPanel />}

        {/* Mobile footer notice */}
        <div className="mt-16 border-t border-brown/10 pt-4 text-center text-[12px] text-muted lg:hidden">
          <p>Local mode: data is saved only in this browser.</p>
          <button onClick={handleLock} className="mt-2 text-brown underline">
            Lock admin
          </button>
        </div>
      </main>
    </div>
  );
}
