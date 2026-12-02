"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  LayoutDashboard,
  ShoppingBag,
  Receipt,
  Sparkles,
  Settings,
  Lock,
  LogOut,
  KeyRound,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { BrandLogo } from "@/components/brand/logo";
import { cn } from "@/lib/utils";
import { listOrders } from "@/lib/local-db";
import { DashboardTab } from "./dashboard-tab";
import { OrdersTab } from "./orders-tab";
import { ExpensesTab } from "./expenses-tab";
import { ReferencesTab } from "./references-tab";
import { SettingsTab } from "./settings-tab";

const ADMIN_PIN = process.env.NEXT_PUBLIC_ADMIN_PIN || "1234";

const TABS = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "orders", label: "Orders", icon: ShoppingBag },
  { key: "expenses", label: "Expenses", icon: Receipt },
  { key: "references", label: "References", icon: Sparkles },
  { key: "settings", label: "Settings", icon: Settings },
] as const;

type TabKey = (typeof TABS)[number]["key"];

export function AdminApp() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") as TabKey) || "dashboard";

  const [unlocked, setUnlocked] = useState<boolean | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>(initialTab);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState(false);
  const [selectedOrderIdForDetail, setSelectedOrderIdForDetail] = useState<string | null>(null);

  // Sync tab with searchParams if it changes
  useEffect(() => {
    const tabParam = searchParams.get("tab") as TabKey | null;
    if (tabParam && tabParam !== "orders") {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  // Check sessionStorage on mount
  useEffect(() => {
    try {
      const isAuth = sessionStorage.getItem("ivory_admin_unlocked") === "true";
      setUnlocked(isAuth);
    } catch {
      setUnlocked(false);
    }
  }, []);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === ADMIN_PIN) {
      try {
        sessionStorage.setItem("ivory_admin_unlocked", "true");
      } catch {}
      setUnlocked(true);
      setPinError(false);
    } else {
      setPinError(true);
      setPinInput("");
    }
  };

  const handleLock = () => {
    try {
      sessionStorage.removeItem("ivory_admin_unlocked");
    } catch {}
    setUnlocked(false);
    setPinInput("");
  };

  const handleSelectOrderFromDashboard = (orderId: string) => {
    const found = listOrders().find((o) => o.id === orderId || o.order_code === orderId);
    if (found) {
      router.push(`/admin/orders/${found.order_code}#expenses`);
    } else {
      router.push(`/admin/orders`);
    }
  };

  if (unlocked === null) {
    return (
      <div className="grid min-h-screen place-items-center bg-cream">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-sage-dark border-t-transparent" />
      </div>
    );
  }

  // PIN Lock Screen
  if (!unlocked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory p-4">
        <div className="card-soft w-full max-w-sm p-8 text-center">
          <BrandLogo className="mx-auto h-auto w-36" sizes="144px" />
          <h1 className="mt-6 font-serif text-2xl text-text">Studio Admin Lock</h1>
          <p className="mt-2 text-xs text-text-muted">
            Enter your 4-digit security PIN to unlock the local dashboard.
          </p>

          <form onSubmit={handleUnlock} className="mt-6 space-y-4">
            <div className="relative">
              <KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
              <Input
                type="password"
                inputMode="numeric"
                maxLength={8}
                autoFocus
                placeholder="Enter PIN (e.g. 1234)"
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value);
                  setPinError(false);
                }}
                className={`pl-10 text-center tracking-widest text-lg font-mono text-text bg-surface border-border ${
                  pinError ? "border-destructive focus:border-destructive" : ""
                }`}
              />
            </div>

            {pinError && (
              <p role="alert" className="text-xs text-destructive animate-in fade-in">
                Incorrect PIN. Default is 1234 in .env.example.
              </p>
            )}

            <Button type="submit" className="w-full">
              Unlock Dashboard
            </Button>
          </form>

          <div className="mt-8 border-t border-border pt-4">
            <Link href="/" className="text-xs text-text-muted hover:text-text underline">
              Return to Website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Unlocked Dashboard with 5 Tabs
  return (
    <div className="min-h-screen bg-surface lg:grid lg:grid-cols-[250px_1fr]">
      {/* Sidebar Navigation */}
      <aside className="bg-ivory border-b border-border p-4 lg:sticky lg:top-0 lg:h-screen lg:flex lg:flex-col lg:border-b-0 lg:border-r lg:p-6">
        <div className="flex items-center justify-between lg:block">
          <Link href="/" aria-label="View site">
            <BrandLogo className="h-10 w-auto lg:h-12" sizes="65px" />
          </Link>
          <div className="flex items-center gap-1.5 mt-2 text-xs text-sage font-medium">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Studio Admin</span>
          </div>
        </div>

        {/* Tab Navigation */}
        <nav
          className="mt-4 flex gap-1.5 overflow-x-auto pb-1 scrollbar-none lg:mt-8 lg:flex-col"
          aria-label="Admin Navigation"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            if (tab.key === "orders") {
              return (
                <Link
                  key={tab.key}
                  href="/admin/orders"
                  className={cn(
                    "flex shrink-0 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition",
                    isActive
                      ? "bg-sage text-on-sage shadow-card font-semibold"
                      : "text-text hover:bg-ivory-deep"
                  )}
                >
                  <Icon className={cn("h-4 w-4", isActive ? "text-on-sage" : "text-sage")} />
                  <span>{tab.label}</span>
                </Link>
              );
            }
            return (
              <button
                key={tab.key}
                onClick={() => {
                  setActiveTab(tab.key);
                  setSelectedOrderIdForDetail(null);
                }}
                className={cn(
                  "flex shrink-0 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition",
                  isActive
                    ? "bg-sage text-on-sage shadow-card font-semibold"
                    : "text-text hover:bg-ivory-deep"
                )}
              >
                <Icon className={cn("h-4 w-4", isActive ? "text-on-sage" : "text-sage")} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Local Mode Footer Note & Lock */}
        <div className="mt-auto hidden border-t border-border pt-4 lg:block space-y-3">
          <p className="text-[12px] leading-relaxed text-text-muted">
            Local mode: data is saved only in this browser.
          </p>

          <button
            onClick={handleLock}
            className="flex items-center gap-2 text-xs font-medium text-text hover:text-destructive transition"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>Lock dashboard</span>
          </button>
        </div>
      </aside>

      {/* Main Tab Content */}
      <main className="p-4 sm:p-6 lg:p-8 max-w-7xl">
        {activeTab === "dashboard" && (
          <DashboardTab onSelectOrder={handleSelectOrderFromDashboard} />
        )}
        {activeTab === "orders" && (
          <OrdersTab initialSelectedOrderId={selectedOrderIdForDetail} />
        )}
        {activeTab === "expenses" && <ExpensesTab />}
        {activeTab === "references" && <ReferencesTab />}
        {activeTab === "settings" && <SettingsTab />}

        {/* Mobile Footer Note */}
        <div className="mt-12 text-center text-xs text-text-muted border-t border-border pt-6 lg:hidden">
          <p>Local mode: data is saved only in this browser.</p>
          <button
            onClick={handleLock}
            className="mt-2 inline-flex items-center gap-1.5 text-xs text-text underline"
          >
            <Lock className="h-3.5 w-3.5" /> Lock dashboard
          </button>
        </div>
      </main>
    </div>
  );
}
