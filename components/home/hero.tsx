"use client";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HeartDivider } from "@/components/brand/botanical";

const ease = [0.22, 1, 0.36, 1] as const;

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-ivory">
      <Image
        src="/images/hero-bg.webp"
        alt="Ivory handmade photo frame, kraft gift box, woven hamper and dried flower bouquet on a wooden craft table"
        fill
        priority
        unoptimized
        sizes="100vw"
        className="object-cover object-right lg:object-[right_center]"
      />
      <div
        className="absolute inset-0 bg-gradient-to-b from-[#FBF3EA]/95 via-[#FBF3EA]/80 to-[#FBF3EA]/15 lg:bg-gradient-to-r lg:from-[#FBF3EA]/95 lg:via-[#FBF3EA]/40 lg:via-42% lg:to-transparent lg:to-55%"
        aria-hidden="true"
      />

      <div className="container relative grid min-h-[82vh] grid-cols-1 items-center gap-8 py-12 sm:py-16 lg:min-h-[88vh] lg:grid-cols-[1.05fr_1fr] lg:py-20">
        <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.0, ease }}>
            <h1 className="font-serif text-5xl font-medium leading-[1.08] text-brown sm:whitespace-nowrap sm:text-6xl lg:text-[4.25rem] xl:text-[4.75rem]">
              Handmade with <span className="font-script text-[1.22em] font-normal text-sage">love</span>
            </h1>
            <HeartDivider className="my-5 text-sage lg:justify-start" />
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.2, ease }}
            className="max-w-md text-balance text-[18px] leading-[1.7] text-ink"
          >
            Photo frames, gift boxes, hampers and bouquets, each one made by hand in Kerala for the people you love.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.35, ease }}
            className="mt-8 flex flex-wrap items-center justify-center gap-3 lg:justify-start"
          >
            <Button asChild size="lg">
              <Link href="/build-a-gift">
                Build your gift <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="border-brown/60 bg-ivory/75 text-brown hover:bg-ivory">
              <Link href="/custom-frame">Frame your memory</Link>
            </Button>
          </motion.div>
        </div>

        {/* Visual breathing space so the craft table & products remain unobstructed */}
        <div className="min-h-[260px] sm:min-h-[340px] lg:hidden" aria-hidden="true" />
        <div className="hidden lg:block" aria-hidden="true" />
      </div>
    </section>
  );
}
