"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Sparkles,
  Truck,
  PenTool,
  Heart,
  PackageCheck,
  MessageCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { FlowerSprig, Sprig } from "@/components/brand/botanical";
import { SmartImage } from "@/components/ui/smart-image";
import { heroTrustItems, heroCollageImages, siteConfig } from "@/lib/config";
import { waLink } from "@/lib/whatsapp";

const iconMap = {
  Sparkles,
  Truck,
  PenTool,
  Heart,
  PackageCheck,
};

export function Hero() {
  const shouldReduceMotion = useReducedMotion();

  // Subtle 200-300ms motion
  const anim = (delay = 0) => ({
    initial: shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    transition: shouldReduceMotion
      ? { duration: 0 }
      : { duration: 0.28, delay, ease: [0.22, 1, 0.36, 1] },
  });

  return (
    <section className="relative overflow-hidden bg-surface">
      <SmartImage
        src="/images/hero-bg.webp"
        alt=""
        fill
        priority
        className="object-cover opacity-50"
        sizes="100vw"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-surface/85 via-ivory/50 to-surface" />

      {/* Decorative botanical sprigs on desktop */}
      <div className="pointer-events-none absolute -left-8 bottom-0 hidden md:block">
        <Sprig className="h-80 w-48 -rotate-12 opacity-25 text-border" />
      </div>
      <div className="pointer-events-none absolute -right-6 top-6 hidden md:block">
        <FlowerSprig className="h-72 w-44 rotate-[20deg] opacity-25 text-border" />
      </div>

      <div className="container relative grid items-center gap-10 pb-16 pt-8 sm:pb-20 sm:pt-12 lg:grid-cols-[1.1fr_1fr] lg:gap-12 lg:pb-24 lg:pt-16">
        {/* Left Column (Desktop) / Top Section (Mobile) */}
        <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
          {/* Eyebrow */}
          <motion.p
            {...anim(0)}
            className="font-sans text-[13px] font-medium uppercase tracking-[0.14em] text-sage"
          >
            HANDMADE IN KERALA
          </motion.p>

          {/* Real Headline */}
          <motion.h1
            {...anim(0.06)}
            className="mt-2 font-serif text-[36px] sm:text-[44px] md:text-[50px] lg:text-[56px] xl:text-[62px] font-semibold text-text leading-[1.12] tracking-tight text-balance max-w-xl"
          >
            Handmade gifts for the people you love
          </motion.h1>

          {/* Description */}
          <motion.p
            {...anim(0.12)}
            className="mt-3.5 max-w-lg font-sans text-[16px] sm:text-[18px] leading-[1.6] text-text-muted"
          >
            Photo frames, gift boxes, hampers and bouquets, each one made by hand in Kerala for the people you love.
          </motion.p>

          {/* CTA Buttons */}
          <motion.div
            {...anim(0.18)}
            className="mt-6 flex w-full flex-col gap-3 sm:w-auto sm:flex-row items-center"
          >
            <Button asChild size="lg" className="w-full sm:w-auto shadow-card">
              <Link href="/build-a-gift">
                Build your gift <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
              <Link href="/custom-frame">Frame your memory</Link>
            </Button>
          </motion.div>

          {/* WhatsApp Text Link */}
          <motion.div {...anim(0.22)} className="mt-3">
            <a
              href={waLink("Hello Ivory ♡ I'd like to ask about custom gifts & photo frames.")}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-text-muted hover:text-sage transition underline underline-offset-4"
            >
              <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
              <span>or order on WhatsApp →</span>
            </a>
          </motion.div>

          {/* Trust Row */}
          <motion.div
            {...anim(0.26)}
            className="mt-6 flex flex-wrap items-center justify-center lg:justify-start gap-x-5 gap-y-2 border-t border-border/80 pt-4 text-xs sm:text-sm text-text-muted font-sans"
          >
            {heroTrustItems.map((item, i) => {
              const Icon = iconMap[item.iconName] || Sparkles;
              return (
                <div key={i} className="flex items-center gap-1.5">
                  <Icon className="h-3.5 w-3.5 text-sage shrink-0" />
                  <span>{item.text}</span>
                </div>
              );
            })}
          </motion.div>

          {/* Script Tagline - subtle, smaller, lighter */}
          <motion.p
            {...anim(0.3)}
            className="mt-3.5 font-script text-[20px] sm:text-[22px] text-text-muted/75 tracking-wide"
          >
            Natural · Handmade · Thoughtful · Timeless
          </motion.p>
        </div>

        {/* Right Column / Mobile Collage (Desktop: 4-image collage, Mobile: 2-image collage) */}
        <motion.div
          {...anim(0.15)}
          className="relative mx-auto w-full max-w-md lg:max-w-none"
        >
          {/* Desktop 4-image grid */}
          <div
            className="hidden lg:grid grid-cols-5 grid-rows-6 gap-3 sm:gap-4"
            style={{ aspectRatio: "1 / 1.05" }}
          >
            {heroCollageImages.map((img) => (
              <div
                key={img.src}
                className={`relative overflow-hidden rounded-[2rem] bg-ivory border border-border ${
                  img.priority ? "shadow-lift" : "shadow-card"
                } ${img.cellDesktop}`}
              >
                <SmartImage
                  src={img.src}
                  alt={img.alt}
                  fill
                  priority={img.priority}
                  sizes={img.sizes}
                  className="object-cover"
                />
              </div>
            ))}
          </div>

          {/* Mobile 2-image collage (fits nicely in screen, no horizontal scroll) */}
          <div className="grid grid-cols-2 gap-3 lg:hidden aspect-[16/9] sm:aspect-[2/1] w-full">
            {heroCollageImages.slice(0, 2).map((img, i) => (
              <div
                key={img.src}
                className="relative overflow-hidden rounded-2xl bg-ivory border border-border shadow-card"
              >
                <SmartImage
                  src={img.src}
                  alt={img.alt}
                  fill
                  priority={i === 0}
                  sizes="50vw"
                  className="object-cover"
                />
              </div>
            ))}
          </div>

          {/* "Made to order in Kerala" pill */}
          <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-surface border border-border px-4 py-2 shadow-card sm:left-6 sm:translate-x-0">
            <p className="whitespace-nowrap font-sans text-[12px] font-medium uppercase tracking-[0.12em] text-text">
              ♡ Made to order in Kerala
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
