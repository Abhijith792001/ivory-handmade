"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";

const VIDEO_RATE = 1.75;
const SAFETY_TIMEOUT_MS = 5500;
const REDUCED_MOTION_MS = 1100;
const EDGE_MASK = "radial-gradient(ellipse 92% 92% at 50% 50%, #000 72%, transparent 100%)";

/** Logo reveal video loader rendered seamlessly on the Ivory (#FBF3EA) surface. */
export function IvoryLoader({
  className,
  label = "Loading",
  compact = false,
  onEnded,
}: {
  className?: string;
  label?: string;
  compact?: boolean;
  onEnded?: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  const applyPlaybackRate = useCallback(() => {
    const v = videoRef.current;
    if (v) v.playbackRate = VIDEO_RATE;
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) {
      setReducedMotion(true);
      return;
    }
    const v = videoRef.current;
    if (v) {
      v.playbackRate = VIDEO_RATE;
      v.play().catch(() => {
        // Autoplay may be blocked; SplashScreen's safety timeout will dismiss cleanly.
      });
    }
  }, []);

  const sizeClass = compact ? "w-44 sm:w-52" : "w-[min(84vw,420px)]";

  return (
    <div role="status" aria-live="polite" className={cn("flex flex-col items-center justify-center", className)}>
      <div
        className={cn("relative aspect-[600/540] overflow-hidden", sizeClass)}
        style={{ maskImage: EDGE_MASK, WebkitMaskImage: EDGE_MASK }}
      >
        {reducedMotion ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src="/loader/ivory-loader-poster.webp"
            alt=""
            className="h-full w-full select-none object-contain"
            draggable={false}
          />
        ) : (
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            loop={!onEnded}
            preload="auto"
            poster="/loader/ivory-loader-poster.webp"
            onLoadedMetadata={applyPlaybackRate}
            onPlay={applyPlaybackRate}
            onEnded={onEnded}
            aria-hidden="true"
            className="h-full w-full select-none object-contain"
          >
            <source src="/loader/ivory-loader.webm" type="video/webm" />
            <source src="/loader/ivory-loader.mp4" type="video/mp4" />
          </video>
        )}
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}

/** Splash screen shown once per browser session. */
export function SplashScreen() {
  const [show, setShow] = useState(false);

  const dismiss = useCallback(() => {
    setShow(false);
    try {
      sessionStorage.setItem("ivory-splash", "1");
    } catch {}
  }, []);

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem("ivory-splash") === "1";
    } catch {}
    if (seen) {
      setShow(false);
      return;
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setShow(true);
    const t = setTimeout(dismiss, reduced ? REDUCED_MOTION_MS : SAFETY_TIMEOUT_MS);
    return () => clearTimeout(t);
  }, [dismiss]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="splash"
          onClick={dismiss}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#FBF3EA]"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, pointerEvents: "none" }}
          transition={{ duration: 0.7, ease: "easeInOut" }}
        >
          <IvoryLoader label="Welcome to Ivory" onEnded={dismiss} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
