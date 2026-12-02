import fs from "fs/promises";
import path from "path";
import sharp from "sharp";

const DIR = path.join(process.cwd(), "public", "images", "gift-builder");

await fs.mkdir(DIR, { recursive: true });

function svgToBuffer(svg) {
  return Buffer.from(svg);
}

// 1. Box Open Top (1600x1600)
const boxOpenTopSvg = `
<svg width="1600" height="1600" viewBox="0 0 1600 1600" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="boxBg" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#FBF7F0"/>
      <stop offset="70%" stop-color="#F4ECE1"/>
      <stop offset="100%" stop-color="#EADDCB"/>
    </radialGradient>
    <linearGradient id="innerShadow" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#5A3A22" stop-opacity="0.35"/>
      <stop offset="10%" stop-color="#5A3A22" stop-opacity="0.08"/>
      <stop offset="90%" stop-color="#5A3A22" stop-opacity="0.08"/>
      <stop offset="100%" stop-color="#5A3A22" stop-opacity="0.4"/>
    </linearGradient>
    <filter id="boxDrop" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="18" stdDeviation="30" flood-color="#4A2E1B" flood-opacity="0.18"/>
    </filter>
  </defs>

  <!-- Canvas background -->
  <rect width="1600" height="1600" fill="#FAF6F0"/>

  <!-- Box outer lip with shadow -->
  <rect x="100" y="100" width="1400" height="1400" rx="36" fill="#FDFBF7" filter="url(#boxDrop)" stroke="#D8C8B5" stroke-width="8"/>

  <!-- Box interior -->
  <rect x="136" y="136" width="1328" height="1328" rx="24" fill="url(#boxBg)"/>

  <!-- Soft paper shred texture pattern -->
  <g opacity="0.35" stroke="#CBB9A3" stroke-width="3" stroke-linecap="round">
    <path d="M 220 280 Q 280 250 340 310 T 480 340" fill="none"/>
    <path d="M 1100 240 Q 1180 290 1260 250" fill="none"/>
    <path d="M 300 1200 Q 360 1260 420 1210" fill="none"/>
    <path d="M 1050 1250 Q 1150 1190 1280 1270" fill="none"/>
    <path d="M 200 700 Q 250 760 210 820" fill="none"/>
    <path d="M 1340 680 Q 1390 750 1350 840" fill="none"/>
  </g>

  <!-- Box inner shadow -->
  <rect x="136" y="136" width="1328" height="1328" rx="24" fill="url(#innerShadow)"/>

  <!-- Subtle brand watermark in center -->
  <g transform="translate(800, 800) scale(1.4)" opacity="0.12" fill="#6B3A1E" text-anchor="middle">
    <text font-family="serif" font-size="44" letter-spacing="8" y="10">IVORY</text>
    <text font-family="serif" font-size="16" letter-spacing="4" y="42">HANDMADE WITH LOVE</text>
  </g>
</svg>
`;

await sharp(svgToBuffer(boxOpenTopSvg)).png().toFile(path.join(DIR, "box-open-top.png"));

// 2. Box Preview Cards (Small, Medium, Large)
const boxSizes = [
  { name: "box-small", label: "Petite Box", capacity: "4 Slots", color: "#F6EEE2" },
  { name: "box-medium", label: "Classic Box", capacity: "7 Slots", color: "#EADDCB" },
  { name: "box-large", label: "Grand Box", capacity: "12 Slots", color: "#DFCFBA" },
];

for (const b of boxSizes) {
  const svg = `
  <svg width="800" height="800" viewBox="0 0 800 800" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="grad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${b.color}"/>
        <stop offset="100%" stop-color="#CBB7A0"/>
      </linearGradient>
      <filter id="sh" x="-10%" y="-10%" width="120%" height="120%">
        <feDropShadow dx="0" dy="12" stdDeviation="20" flood-color="#4A2E1B" flood-opacity="0.16"/>
      </filter>
    </defs>
    <rect width="800" height="800" fill="#FAF6F0"/>
    <rect x="140" y="140" width="520" height="520" rx="28" fill="url(#grad)" filter="url(#sh)" stroke="#BFA88F" stroke-width="4"/>
    <!-- Lid border line -->
    <rect x="160" y="160" width="480" height="480" rx="18" fill="none" stroke="#6B3A1E" stroke-opacity="0.12" stroke-width="3"/>
    <!-- Ribbon cross -->
    <rect x="375" y="140" width="50" height="520" fill="#6E7F52" opacity="0.85"/>
    <rect x="140" y="375" width="520" height="50" fill="#6E7F52" opacity="0.85"/>
    <!-- Bow center -->
    <circle cx="400" cy="400" r="32" fill="#586741"/>
    <text x="400" y="610" font-family="serif" font-size="28" fill="#5A3A22" font-weight="600" text-anchor="middle">${b.label}</text>
    <text x="400" y="638" font-family="sans-serif" font-size="16" fill="#8C7A70" text-anchor="middle">${b.capacity}</text>
  </svg>
  `;
  await sharp(svgToBuffer(svg)).png().toFile(path.join(DIR, `${b.name}.png`));
}

// 3. Transparent Item Cutouts (800x800 transparent PNG)
const items = [
  { name: "item-choc-truffle", label: "Truffles", icon: "🍫", color: "#4E2B16" },
  { name: "item-choc-bar", label: "Craft Bar", icon: "🍫", color: "#6A3B22" },
  { name: "item-earrings", label: "Pearl Drops", icon: "✨", color: "#D4AF6A" },
  { name: "item-bracelet", label: "Gold Charm", icon: "💫", color: "#C9A45C" },
  { name: "item-candle-bubble", label: "Bubble Candle", icon: "🕯️", color: "#F0E4D5" },
  { name: "item-candle-jar", label: "Vanilla Jar", icon: "🕯️", color: "#EAD6BD" },
  { name: "item-dried-bunch", label: "Dried Bunch", icon: "🌾", color: "#C2A882" },
  { name: "item-rose", label: "Preserved Rose", icon: "🌹", color: "#A83838" },
  { name: "item-perfume", label: "Jasmine Mist", icon: "🌸", color: "#E0D0BE" },
  { name: "item-keychain-heart", label: "Resin Heart", icon: "🤍", color: "#E7CFCD" },
  { name: "item-keychain-name", label: "Tag Charm", icon: "🏷️", color: "#C79E75" },
  { name: "item-mini-frame", label: "Mini Frame", icon: "🖼️", color: "#5C3A22" },
  { name: "item-card", label: "Floral Card", icon: "💌", color: "#F7EFE4" },
  { name: "item-teddy", label: "Linen Teddy", icon: "🧸", color: "#B89B7E" },
  { name: "item-lip-balm", label: "Rose Balm", icon: "💄", color: "#D98880" },
  { name: "item-face-mist", label: "Rose Water", icon: "💧", color: "#E8C5B8" },
];

for (const it of items) {
  const svg = `
  <svg width="800" height="800" viewBox="0 0 800 800" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="cutoutSh" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="${it.color}" stop-opacity="0.95"/>
        <stop offset="85%" stop-color="${it.color}" stop-opacity="0.85"/>
        <stop offset="100%" stop-color="#4A2E1B" stop-opacity="0.75"/>
      </radialGradient>
      <filter id="softDrop" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="16" stdDeviation="22" flood-color="#3D2413" flood-opacity="0.25"/>
      </filter>
    </defs>
    <!-- Background is completely transparent -->
    <g filter="url(#softDrop)">
      <!-- Main product circular/curved base plate -->
      <rect x="180" y="180" width="440" height="440" rx="90" fill="url(#cutoutSh)" stroke="#FFFFFF" stroke-opacity="0.4" stroke-width="6"/>
      <circle cx="400" cy="400" r="160" fill="#FFFFFF" fill-opacity="0.15"/>
      <text x="400" y="420" font-size="140" text-anchor="middle">${it.icon}</text>
      <text x="400" y="560" font-family="serif" font-size="34" fill="#FFFFFF" font-weight="600" text-anchor="middle" letter-spacing="1">${it.label}</text>
    </g>
  </svg>
  `;
  await sharp(svgToBuffer(svg)).png().toFile(path.join(DIR, `${it.name}.png`));
}

// 4. Note Card Image (800x500)
const noteCardSvg = `
<svg width="800" height="500" viewBox="0 0 800 500" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <filter id="ncSh" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="8" stdDeviation="16" flood-color="#5A3A22" flood-opacity="0.14"/>
    </filter>
  </defs>
  <rect x="30" y="30" width="740" height="440" rx="16" fill="#FBF7EE" filter="url(#ncSh)" stroke="#E5D9C8" stroke-width="3"/>
  <rect x="46" y="46" width="708" height="408" rx="10" fill="none" stroke="#6B3A1E" stroke-opacity="0.15" stroke-width="1.5" stroke-dasharray="6 4"/>
  <!-- Corner sprig icon -->
  <path d="M 680 410 Q 640 370 600 400 M 640 370 Q 660 340 680 350" stroke="#6E7F52" stroke-width="2.5" fill="none" stroke-linecap="round"/>
</svg>
`;
await sharp(svgToBuffer(noteCardSvg)).png().toFile(path.join(DIR, "notecard-bg.png"));

console.log("Generated all gift builder placeholders in public/images/gift-builder/");
