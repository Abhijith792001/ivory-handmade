"use client";
import { frameGeometry } from "@/lib/frame";
import { cn } from "@/lib/utils";
import type { FrameStyle } from "@/types";

export function mouldingBackground(style: Pick<FrameStyle, "color" | "texture" | "name">) {
  const name = style.name.toLowerCase();
  if (name.includes("gold")) {
    return "linear-gradient(135deg, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0) 22%, rgba(255,255,255,0.4) 42%, rgba(0,0,0,0.18) 65%, rgba(255,255,255,0.3) 85%, rgba(0,0,0,0.22) 100%), repeating-linear-gradient(90deg, rgba(255,255,255,0.06) 0 1px, transparent 1px 3px), linear-gradient(135deg, #ECC880 0%, #D4AF6A 40%, #B89248 70%, #9C7830 100%)";
  }
  if (name.includes("walnut")) {
    return "repeating-linear-gradient(90deg, rgba(20,10,5,0.2) 0 1px, transparent 1px 4px, rgba(20,10,5,0.12) 4px 5px, transparent 5px 9px), repeating-linear-gradient(0deg, rgba(0,0,0,0.08) 0 1px, transparent 1px 7px), linear-gradient(135deg, #6B442A 0%, #5C3A22 45%, #422817 100%)";
  }
  if (name.includes("white")) {
    return "repeating-linear-gradient(90deg, rgba(0,0,0,0.02) 0 1px, transparent 1px 6px), linear-gradient(135deg, #FFFFFF 0%, #F7F5F0 50%, #ECE7DE 100%)";
  }
  if (name.includes("black")) {
    return "repeating-linear-gradient(90deg, rgba(255,255,255,0.04) 0 1px, transparent 1px 5px), repeating-linear-gradient(0deg, rgba(0,0,0,0.15) 0 1px, transparent 1px 7px), linear-gradient(135deg, #2D2B2A 0%, #222020 50%, #151414 100%)";
  }
  // Natural wood default
  return "repeating-linear-gradient(90deg, rgba(120,75,30,0.08) 0 1px, transparent 1px 4px, rgba(120,75,30,0.05) 4px 6px, transparent 6px 10px), repeating-linear-gradient(0deg, rgba(60,35,15,0.04) 0 1px, transparent 1px 8px), linear-gradient(135deg, #D6AB7E 0%, #C89B6D 45%, #B58455 100%)";
}

/**
 * CSS rendering of a framed print at true proportions with realistic HTML/CSS moulding,
 * bevelled edges, wood grain, optional mount/mat with bevel cut, and glass reflection.
 * `ppi` = screen pixels per real inch, so several frames drawn with the same
 * ppi are at correct relative scale.
 */
export function FramedPhoto({
  src,
  dims,
  ppi,
  style,
  mat,
  engraving,
  className,
  engravingFont,
  showGlass = true,
}: {
  src?: string | null;
  dims: { w: number; h: number };
  ppi: number;
  style: FrameStyle;
  mat: boolean;
  engraving?: string;
  className?: string;
  engravingFont?: string;
  showGlass?: boolean;
}) {
  const geo = frameGeometry(dims, mat, !!engraving);
  const m = Math.max(2, geo.moulding * ppi);
  const matPx = geo.mat * ppi;
  const plaquePx = geo.plaque * ppi;

  const styleName = style.name.toLowerCase();
  const isWhite = styleName.includes("white");
  const isDark = styleName.includes("black") || styleName.includes("walnut");
  const isGold = styleName.includes("gold");

  // Bevel highlights: lighter top-left, darker bottom-right
  const tlHighlight = isWhite
    ? "rgba(255,255,255,0.95)"
    : isGold
    ? "rgba(255,255,255,0.7)"
    : isDark
    ? "rgba(255,255,255,0.22)"
    : "rgba(255,255,255,0.45)";

  const brShadow = isWhite
    ? "rgba(180,170,160,0.25)"
    : isDark
    ? "rgba(0,0,0,0.65)"
    : isGold
    ? "rgba(100,70,20,0.5)"
    : "rgba(60,35,15,0.45)";

  return (
    <div
      className={cn("relative transition-all duration-300", className)}
      style={{
        width: geo.outerW * ppi,
        height: geo.outerH * ppi,
        padding: m,
        background: mouldingBackground(style),
        boxShadow: [
          // Outer bevel highlight top-left
          `inset 1.5px 1.5px 2px ${tlHighlight}`,
          // Outer bevel shadow bottom-right
          `inset -1.5px -1.5px 2px ${brShadow}`,
          // Inner frame drop/cavity shadow onto mat/photo
          `inset 0 0 ${Math.max(2, m * 0.45)}px rgba(0,0,0,0.32)`,
          // Realistic multi-tier wall drop shadow
          `0 ${Math.max(3, ppi * 0.35)}px ${Math.max(6, ppi * 0.9)}px -${Math.max(2, ppi * 0.15)}px rgba(40,25,15,0.38)`,
          `0 ${Math.max(8, ppi * 0.8)}px ${Math.max(18, ppi * 1.8)}px -${Math.max(4, ppi * 0.3)}px rgba(40,25,15,0.22)`,
        ].join(", "),
      }}
    >
      <div
        className="flex h-full w-full flex-col items-center"
        style={{
          background: mat || engraving ? "#FAF8F5" : "#141414",
          padding: matPx,
          boxShadow: `inset 0 ${Math.max(1, m / 5)}px ${Math.max(2, m / 2.5)}px rgba(0,0,0,0.3)`,
        }}
      >
        <div
          className="relative w-full overflow-hidden bg-cream"
          style={{
            height: dims.h * ppi,
            boxShadow: mat
              ? "0 0 0 1px rgba(0,0,0,0.1), inset 1px 1px 3px rgba(0,0,0,0.25), inset -1px -1px 2px rgba(255,255,255,0.6)"
              : "inset 0 1px 3px rgba(0,0,0,0.35)",
          }}
        >
          {src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={src}
              alt="Your photo in the frame"
              className="absolute inset-0 h-full w-full object-cover"
              draggable={false}
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-beige/50 to-cream" />
          )}

          {/* Realistic glass sheen with subtle diagonal reflections */}
          {showGlass && (
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "linear-gradient(125deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.06) 28%, transparent 45%, rgba(255,255,255,0.08) 72%, rgba(255,255,255,0.18) 100%)",
              }}
            />
          )}
        </div>

        {engraving && (
          <div
            className="flex w-full items-center justify-center overflow-hidden whitespace-nowrap text-brown"
            style={{
              height: plaquePx + matPx,
              marginBottom: -matPx,
              fontSize: Math.max(6, plaquePx * 0.5),
              fontFamily: engravingFont,
            }}
          >
            {engraving}
          </div>
        )}
      </div>
    </div>
  );
}
