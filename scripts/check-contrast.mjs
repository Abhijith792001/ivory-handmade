// scripts/check-contrast.mjs
// Verifies WCAG AA contrast ratios for the Ivory design tokens.

function hexToRgb(hex) {
  const clean = hex.replace("#", "");
  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function relativeLuminance({ r, g, b }) {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function contrastRatio(hex1, hex2) {
  const l1 = relativeLuminance(hexToRgb(hex1));
  const l2 = relativeLuminance(hexToRgb(hex2));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

const tokens = {
  surface: "#FFFFFF",
  ivory: "#F7F1E8",
  ivoryDeep: "#EFE5D6",
  border: "#E8DCCB",
  sage: "#4F5E3A",
  sageHover: "#3F4C2E",
  sageSoft: "#E9EDE1",
  terracotta: "#B5562F",
  text: "#3B2416",
  textMuted: "#6B5444",
  onSage: "#FFFFFF",
};

const checks = [
  { fg: "text", bg: "surface", label: "--text on --surface", min: 4.5, type: "normal" },
  { fg: "text", bg: "ivory", label: "--text on --ivory", min: 4.5, type: "normal" },
  { fg: "text", bg: "ivoryDeep", label: "--text on --ivory-deep", min: 4.5, type: "normal" },
  { fg: "text", bg: "sageSoft", label: "--text on --sage-soft", min: 4.5, type: "normal" },
  { fg: "textMuted", bg: "surface", label: "--text-muted on --surface", min: 4.5, type: "normal" },
  { fg: "textMuted", bg: "ivory", label: "--text-muted on --ivory", min: 4.5, type: "normal" },
  { fg: "textMuted", bg: "ivoryDeep", label: "--text-muted on --ivory-deep", min: 4.5, type: "normal" },
  { fg: "textMuted", bg: "sageSoft", label: "--text-muted on --sage-soft", min: 4.5, type: "normal" },
  { fg: "onSage", bg: "sage", label: "--on-sage on --sage (buttons)", min: 4.5, type: "normal" },
  { fg: "onSage", bg: "sageHover", label: "--on-sage on --sage-hover", min: 4.5, type: "normal" },
  { fg: "sage", bg: "surface", label: "--sage on --surface (links/tabs)", min: 4.5, type: "normal" },
  { fg: "sage", bg: "ivory", label: "--sage on --ivory", min: 4.5, type: "normal" },
  { fg: "sage", bg: "sageSoft", label: "--sage on --sage-soft (badges)", min: 4.5, type: "normal" },
  { fg: "terracotta", bg: "surface", label: "--terracotta on --surface (badge)", min: 4.5, type: "normal" },
  { fg: "terracotta", bg: "ivory", label: "--terracotta on --ivory", min: 4.0, type: "large/badge" },
  { fg: "onSage", bg: "terracotta", label: "white text on --terracotta badge", min: 4.0, type: "badge" },
];

console.log("\n=======================================================");
console.log("       Ivory Design System - WCAG Contrast Check");
console.log("=======================================================\n");

let failed = 0;
const results = [];

for (const c of checks) {
  const fgColor = tokens[c.fg];
  const bgColor = tokens[c.bg];
  const ratio = contrastRatio(fgColor, bgColor);
  const pass = ratio >= c.min;
  const rating = ratio >= 7.0 ? "AAA" : ratio >= 4.5 ? "AA" : ratio >= 3.0 ? "AA Large" : "FAIL";

  if (!pass) failed++;

  results.push({
    "Pair / Description": c.label,
    Foreground: `${c.fg} (${fgColor})`,
    Background: `${c.bg} (${bgColor})`,
    "Contrast Ratio": `${ratio.toFixed(2)}:1`,
    Target: `>= ${c.min}:1`,
    Status: pass ? `✓ PASS (${rating})` : `✗ FAIL (${rating})`,
  });
}

console.table(results);

if (failed > 0) {
  console.error(`\n❌ ${failed} contrast check(s) failed WCAG requirements!\n`);
  process.exit(1);
} else {
  console.log("\n✓ All color pairs pass WCAG AA standards!\n");
}
