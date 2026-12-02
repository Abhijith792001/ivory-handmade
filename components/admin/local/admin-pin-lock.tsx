"use client";
import { useState } from "react";
import { Lock, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BrandLogo } from "@/components/brand/logo";

interface Props {
  onUnlock: () => void;
}

export function AdminPinLock({ onUnlock }: Props) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const expected = process.env.NEXT_PUBLIC_ADMIN_PIN || "1234";
    if (pin.trim() === expected.trim()) {
      sessionStorage.setItem("ivory-admin-unlocked", "1");
      onUnlock();
    } else {
      setError(true);
      setPin("");
    }
  };

  return (
    <div className="flex min-h-[80vh] items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-3xl bg-ivory border border-brown/15 p-8 shadow-soft text-center">
        <BrandLogo className="mx-auto h-12 w-auto" />
        <div className="mx-auto mt-6 grid h-12 w-12 place-items-center rounded-full bg-cream text-brown">
          <Lock className="h-6 w-6" />
        </div>
        <h1 className="mt-4 font-serif text-2xl text-brown">Studio Admin Lock</h1>
        <p className="mt-2 text-[14px] text-ink">
          Enter your 4-digit PIN to access orders, expenses and references.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <Input
              type="password"
              inputMode="numeric"
              maxLength={8}
              autoFocus
              placeholder="Enter PIN (default 1234)"
              value={pin}
              onChange={(e) => {
                setError(false);
                setPin(e.target.value);
              }}
              className="text-center tracking-widest text-lg font-mono bg-cream border-brown/20"
            />
            {error && (
              <p className="mt-2 text-[13px] text-destructive">Incorrect PIN. Try again.</p>
            )}
          </div>
          <Button type="submit" size="lg" className="w-full rounded-full">
            Unlock Studio <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </form>

        <p className="mt-6 text-[12px] text-muted">
          Local mode: stored in this browser session. PIN configured in <code className="bg-cream px-1.5 py-0.5 rounded">NEXT_PUBLIC_ADMIN_PIN</code>.
        </p>
      </div>
    </div>
  );
}
