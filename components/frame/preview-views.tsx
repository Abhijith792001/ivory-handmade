"use client";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { FramedPhoto } from "./framed-photo";
import { frameGeometry, printDims, type Orientation } from "@/lib/frame";
import { cn, formatINR } from "@/lib/utils";
import type { FrameSize, FrameStyle } from "@/types";

export function useElementWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

interface Common {
  src?: string | null;
  style: FrameStyle;
  mat: boolean;
  engraving?: string;
  engravingFont?: string;
}

export type WallColor = "cream" | "white" | "sage" | "dark";

const WALL_THEMES: Record<
  WallColor,
  {
    label: string;
    bg: string;
    dot: string;
    textDark: boolean;
    furnitureTop: string;
    furnitureBody: string;
    furnitureStroke: string;
    vaseColor: string;
  }
> = {
  cream: {
    label: "Cream linen",
    bg: "linear-gradient(180deg, #EFE4D6 0%, #E8DACA 100%)",
    dot: "#E8DACA",
    textDark: true,
    furnitureTop: "#B98E66",
    furnitureBody: "#C9A27C",
    furnitureStroke: "#A57D57",
    vaseColor: "#F6EEE2",
  },
  white: {
    label: "Gallery white",
    bg: "linear-gradient(180deg, #F9F9F8 0%, #ECEBE7 100%)",
    dot: "#ECEBE7",
    textDark: true,
    furnitureTop: "#8C8984",
    furnitureBody: "#A8A5A0",
    furnitureStroke: "#7C7974",
    vaseColor: "#FFFFFF",
  },
  sage: {
    label: "Botanical sage",
    bg: "linear-gradient(180deg, #8E9F80 0%, #7A8B6C 100%)",
    dot: "#7A8B6C",
    textDark: false,
    furnitureTop: "#564434",
    furnitureBody: "#6F5945",
    furnitureStroke: "#4A392A",
    vaseColor: "#F4EFE6",
  },
  dark: {
    label: "Midnight studio",
    bg: "linear-gradient(180deg, #2D2B29 0%, #1F1D1C 100%)",
    dot: "#1F1D1C",
    textDark: false,
    furnitureTop: "#614D3C",
    furnitureBody: "#4A392B",
    furnitureStroke: "#36291E",
    vaseColor: "#E8DFD3",
  },
};

/** Single framed photo, scaled to fit the stage. */
export function FrameStage({ dims, ...p }: Common & { dims: { w: number; h: number } }) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const geo = frameGeometry(dims, p.mat, !!p.engraving);
  const maxH = 380;
  const ppi = width ? Math.min((width * 0.78) / geo.outerW, maxH / geo.outerH) : 0;
  return (
    <div
      ref={ref}
      className="relative flex h-[460px] sm:h-[500px] items-center justify-center overflow-hidden rounded-[2rem] bg-[radial-gradient(ellipse_at_center,#FBF5ED_0%,#F0E5D6_75%)] border border-brown/10 shadow-soft"
    >
      {ppi > 0 && (
        <motion.div
          key={`${dims.w}x${dims.h}-${p.style.id}-${p.mat}`}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4 }}
        >
          <FramedPhoto {...p} dims={dims} ppi={ppi} />
        </motion.div>
      )}
      <div className="absolute bottom-4 left-0 right-0 flex justify-center">
        <span className="rounded-full bg-ivory/80 backdrop-blur-sm px-4 py-1 text-[13px] text-muted shadow-sm">
          Print {dims.w}″ × {dims.h}″ · Framed outer {geo.outerW.toFixed(1)}″ × {geo.outerH.toFixed(1)}″
        </span>
      </div>
    </div>
  );
}

/**
 * Room-wall mockup drawn at true scale: the wall shown is 84 inches wide,
 * with a 48-inch sideboard and a 30-inch-tall vase for reference.
 * Allows switching between wall colors (Cream, White, Sage, Dark).
 */
export function WallPreview({
  dims,
  wallColor = "cream",
  onWallColorChange,
  ...p
}: Common & {
  dims: { w: number; h: number };
  wallColor?: WallColor;
  onWallColorChange?: (color: WallColor) => void;
}) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const [color, setColor] = useState<WallColor>(wallColor);
  const activeColor = onWallColorChange ? wallColor : color;
  const theme = WALL_THEMES[activeColor] || WALL_THEMES.cream;

  const handleColorChange = (c: WallColor) => {
    setColor(c);
    onWallColorChange?.(c);
  };

  const WALL_IN = 84;
  const ppi = width / WALL_IN;
  const H = 480;
  const boardTop = H - 30 * ppi;
  const geo = frameGeometry(dims, p.mat, !!p.engraving);
  const frameBottom = boardTop - 16 * ppi;

  return (
    <div
      ref={ref}
      className="relative overflow-hidden rounded-[2rem] transition-colors duration-500 shadow-soft border border-brown/10"
      style={{ height: H, background: theme.bg }}
    >
      {/* Soft window light ray */}
      <div className="pointer-events-none absolute -left-20 -top-10 h-[140%] w-1/2 rotate-12 bg-[linear-gradient(90deg,rgba(255,255,255,0)_0%,rgba(255,250,240,0.45)_50%,rgba(255,255,255,0)_100%)] blur-2xl" />
      <div className="absolute inset-0 opacity-40" style={{ backgroundImage: "var(--linen)" }} />

      {width > 0 && (
        <>
          <motion.div
            key={`${dims.w}x${dims.h}-${activeColor}`}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="absolute left-1/2 -translate-x-1/2"
            style={{ top: Math.max(16, frameBottom - geo.outerH * ppi) }}
          >
            <FramedPhoto {...p} dims={dims} ppi={ppi} />
          </motion.div>

          {/* 48" Sideboard to scale */}
          <div className="absolute left-1/2 -translate-x-1/2" style={{ top: boardTop, width: 48 * ppi, height: 30 * ppi }}>
            <div className="h-[10%] rounded-t-sm shadow-[0_6px_14px_rgba(40,25,15,0.3)]" style={{ background: theme.furnitureTop }} />
            <div className="flex h-[78%] gap-[2%] px-[3%] py-[4%]" style={{ background: theme.furnitureBody }}>
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="flex-1 rounded-[2px] border"
                  style={{ borderColor: `${theme.furnitureStroke}80`, background: `${theme.furnitureTop}90` }}
                />
              ))}
            </div>
            <div className="flex h-[12%] justify-between px-[6%]">
              <div className="w-[3%]" style={{ background: theme.furnitureStroke }} />
              <div className="w-[3%]" style={{ background: theme.furnitureStroke }} />
            </div>
          </div>

          {/* Vase with dried eucalyptus sprigs */}
          <svg
            className="absolute"
            viewBox="0 0 40 120"
            style={{ left: `calc(50% + ${15 * ppi}px)`, top: boardTop - 16 * ppi, width: 5.5 * ppi, height: 16 * ppi }}
            aria-hidden
          >
            <path d="M20 118 C 8 118, 6 100, 12 86 C 14 80, 14 74, 16 70 L 24 70 C 26 74, 26 80, 28 86 C 34 100, 32 118, 20 118 Z" fill={theme.vaseColor} stroke="#C4B39B" />
            <g stroke="#6E7F52" fill="none" strokeWidth={1.2}>
              <path d="M20 70 C 18 50, 10 30, 6 6" />
              <path d="M20 70 C 22 46, 28 26, 34 10" />
              <path d="M20 70 V 14" />
            </g>
            {[[6, 6], [34, 10], [20, 14], [10, 26], [30, 28]].map(([x, y]) => (
              <circle key={`${x}${y}`} cx={x} cy={y} r={2.5} fill="#D4DFCA" stroke="#8CA077" strokeWidth={0.5} />
            ))}
          </svg>
          <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-[#4A3C2F]/20" />
        </>
      )}

      {/* Wall color selector pills */}
      <div className="absolute top-4 left-4 flex items-center gap-1.5 rounded-full bg-ivory/85 backdrop-blur-md p-1 shadow-sm">
        {(Object.keys(WALL_THEMES) as WallColor[]).map((c) => (
          <button
            key={c}
            onClick={() => handleColorChange(c)}
            title={WALL_THEMES[c].label}
            aria-label={`Wall color: ${WALL_THEMES[c].label}`}
            className={cn(
              "h-6 w-6 rounded-full border border-black/15 transition-transform",
              activeColor === c ? "scale-110 ring-2 ring-sage ring-offset-1 ring-offset-cream" : "opacity-80 hover:scale-105"
            )}
            style={{ background: WALL_THEMES[c].dot }}
          />
        ))}
      </div>

      <p className="absolute bottom-3 right-4 rounded-full bg-ivory/85 backdrop-blur-md px-3 py-1 text-[13px] text-muted shadow-sm">
        Shown to scale above a 48″ sideboard
      </p>
    </div>
  );
}

/**
 * Tabletop easel view with standing easel strut shadow and interactive CSS 3D tilt on hover.
 */
export function TablePreview({ dims, ...p }: Common & { dims: { w: number; h: number } }) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const [tilt, setTilt] = useState({ x: 4, y: 0 });
  const geo = frameGeometry(dims, p.mat, !!p.engraving);
  const maxH = 290;
  const ppi = width ? Math.min((width * 0.6) / geo.outerW, maxH / geo.outerH) : 0;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5; // -0.5 to 0.5
    setTilt({ x: 4 - (e.clientY - rect.top) / rect.height * 2, y: x * 12 });
  };

  const handleMouseLeave = () => {
    setTilt({ x: 4, y: 0 });
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative flex h-[480px] flex-col items-center justify-end overflow-hidden rounded-[2rem] bg-gradient-to-b from-[#FAF4ED] via-[#F2E7D9] to-[#D8C7B4] border border-brown/10 shadow-soft"
      style={{ perspective: "1000px" }}
    >
      {/* Wall backdrop behind table */}
      <div className="absolute inset-0 h-[68%] bg-gradient-to-b from-[#F9F3EA] to-[#EFE2D2] opacity-90" />
      <div className="absolute inset-0 opacity-25" style={{ backgroundImage: "var(--linen)" }} />

      {/* Frame resting on easel */}
      {ppi > 0 && (
        <div className="relative z-10 mb-8 flex flex-col items-center">
          {/* Standing easel strut diagonal shadow behind frame */}
          <div
            className="pointer-events-none absolute -bottom-3 left-1/2 -translate-x-1/2 w-4/5 h-20 opacity-45 blur-md"
            style={{
              background: "radial-gradient(ellipse at 50% 100%, rgba(40,20,10,0.6) 0%, rgba(40,20,10,0) 70%)",
              transform: "rotateX(75deg) translateZ(-10px) scale(1.3, 2)",
            }}
          />

          {/* Frame with subtle CSS 3D tilt */}
          <div
            className="transition-transform duration-200 ease-out"
            style={{
              transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
              transformStyle: "preserve-3d",
            }}
          >
            <FramedPhoto {...p} dims={dims} ppi={ppi} />
          </div>

          {/* Contact shadow right where the bottom edge touches the wood tabletop */}
          <div
            className="mt-[-2px] h-3 w-[92%] rounded-full opacity-60 blur-[2px]"
            style={{ background: "rgba(35,20,10,0.7)" }}
          />
        </div>
      )}

      {/* Wooden tabletop */}
      <div className="relative z-0 h-[32%] w-full border-t border-[#BA9371] bg-gradient-to-b from-[#C49B75] via-[#B88E67] to-[#996F48] shadow-inner">
        {/* Soft wood grain texture */}
        <div
          className="absolute inset-0 opacity-15"
          style={{
            backgroundImage:
              "repeating-linear-gradient(90deg, rgba(0,0,0,0.15) 0 1px, transparent 1px 12px), repeating-linear-gradient(0deg, rgba(255,255,255,0.1) 0 1px, transparent 1px 4px)",
          }}
        />
        {/* Tabletop beveled edge highlight */}
        <div className="h-1 w-full bg-gradient-to-r from-transparent via-white/40 to-transparent" />
      </div>

      <div className="absolute bottom-3 left-0 right-0 z-20 flex justify-center">
        <span className="rounded-full bg-ivory/85 backdrop-blur-md px-4 py-1 text-[13px] text-muted shadow-sm">
          Standing table display · hover to tilt
        </span>
      </div>
    </div>
  );
}

/**
 * Size Comparison: shows all sizes to true relative scale on a wall scene
 * above a stylish silhouette furniture line, preventing card overflow.
 */
export function SizeComparison({
  sizes,
  orientation,
  selectedId,
  onSelect,
  src,
  style,
}: {
  sizes: FrameSize[];
  orientation: Orientation;
  selectedId: string;
  onSelect: (s: FrameSize) => void;
  src?: string | null;
  style: FrameStyle;
}) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const [scaleMode, setScaleMode] = useState<"all" | "desk" | "wall">("all");

  const all = sizes.map((s) => ({ s, d: printDims(s, orientation) }));

  // Filter based on view mode
  const filtered = all.filter(({ s }) => {
    const isDesk = s.width_in <= 7 && s.height_in <= 7;
    if (scaleMode === "desk") return isDesk;
    if (scaleMode === "wall") return !isDesk;
    return true;
  });

  // Calculate proportional PPI to fit smoothly without overflow
  const maxDimH = Math.max(...filtered.map(({ d }) => d.h));
  const totalW = filtered.reduce((acc, { d }) => acc + d.w + 1.6, 0);

  // Allow comfortable sizing on both mobile and desktop
  const availableW = Math.max(280, width - 40);
  const rows = width < 600 ? (scaleMode === "all" ? 2.8 : 1.8) : (scaleMode === "all" ? 2.2 : 1.4);
  const ppi = width
    ? Math.min((availableW * rows) / totalW, (width < 600 ? 150 : 185) / maxDimH)
    : 0;

  return (
    <div
      ref={ref}
      className="relative overflow-hidden rounded-[2rem] bg-gradient-to-b from-[#FBF5ED] via-[#F3E7D8] to-[#EBE0CF] border border-brown/10 p-5 sm:p-7 shadow-soft"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-serif text-2xl text-ink">To-scale size comparison</h3>
          <p className="text-[14px] text-muted">All sizes drawn at matching scale with your photo</p>
        </div>
        <div className="flex gap-1 rounded-full bg-ivory/80 p-1 text-[12px] shadow-sm">
          {(
            [
              ["all", "All sizes"],
              ["desk", "Desk (2×2 – 5×7)"],
              ["wall", "Wall (A5 – A2)"],
            ] as const
          ).map(([m, label]) => (
            <button
              key={m}
              onClick={() => setScaleMode(m)}
              className={cn(
                "rounded-full px-3 py-1 font-medium transition",
                scaleMode === m ? "bg-brown text-ivory shadow-xs" : "text-brown hover:bg-beige/40"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {ppi > 0 && (
        <div className="flex flex-wrap items-end justify-center gap-x-4 gap-y-7 pb-4">
          {filtered.map(({ s, d }) => {
            const isSelected = s.id === selectedId;
            return (
              <button
                key={s.id}
                onClick={() => onSelect(s)}
                className={cn(
                  "group flex flex-col items-center gap-1.5 rounded-xl p-1.5 transition-transform duration-200",
                  isSelected ? "scale-105" : "opacity-85 hover:opacity-100 hover:-translate-y-1"
                )}
                aria-pressed={isSelected}
                aria-label={`${s.label}, ${d.w} by ${d.h} inches, ${formatINR(s.price)}`}
              >
                <div
                  className={cn(
                    "rounded-sm transition-all duration-300",
                    isSelected ? "ring-2 ring-sage ring-offset-4 ring-offset-[#F7EDE2]" : ""
                  )}
                >
                  <FramedPhoto src={src} dims={d} ppi={ppi} style={style} mat={false} />
                </div>
                <span className={cn("label mt-1 text-[13px]", isSelected ? "text-sage-dark font-semibold" : "text-brown")}>
                  {s.label}
                </span>
                <span className="-mt-1 text-[12px] text-muted">{formatINR(s.price)}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Decorative furniture silhouette at bottom for realistic scale anchor */}
      <div className="mt-4 flex items-center justify-between border-t border-brown/15 pt-3 text-[13px] text-muted">
        <span className="flex items-center gap-2">
          <span className="inline-block h-3 w-8 rounded-t-sm bg-brown/20" /> Table & shelf sizes
        </span>
        <span className="flex items-center gap-2">
          <span className="inline-block h-4 w-12 rounded-t-sm bg-brown/30" /> Wall gallery sizes
        </span>
        <span>Tap any size to select</span>
      </div>
    </div>
  );
}
