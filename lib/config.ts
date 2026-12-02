// Central, env-driven site configuration. Everything a shop owner may want to
// change without touching components lives here.

const numEnv = (val: string | undefined, fallback: number) => {
  if (val == null || val.trim() === "") return fallback;
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
};

export const siteConfig = {
  name: "Ivory",
  tagline: "Handmade with love",
  description:
    "Handmade photo frames, gifts, hampers and bouquets from Kerala. Build your own gift box or frame your favourite memory, made by hand with love.",
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919999999999",
  freeDeliveryCity: process.env.NEXT_PUBLIC_FREE_DELIVERY_CITY ?? "Kochi",
  freeDeliveryMin: numEnv(process.env.NEXT_PUBLIC_FREE_DELIVERY_MIN, 999),
  deliveryFee: numEnv(process.env.NEXT_PUBLIC_DELIVERY_FEE, 80),
  instagram: process.env.NEXT_PUBLIC_INSTAGRAM_URL || "https://instagram.com",
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "hello@ivoryhandmade.in",
  location: "Kerala, India",
  /** Minimum days between ordering and delivery (handmade lead time). */
  leadDays: 2,
  timeSlots: ["10 AM – 1 PM", "1 PM – 4 PM", "4 PM – 7 PM", "7 PM – 9 PM"],
};

const PLACEHOLDER_TOKENS = ["your-project", "your-anon-key", "your-service-role-key", "placeholder", "example", "xxxx"];

export function isRealEnvValue(val?: string): boolean {
  const v = val?.trim().toLowerCase();
  if (!v) return false;
  return !PLACEHOLDER_TOKENS.some((p) => v.includes(p));
}

function isValidHttpUrl(val?: string): boolean {
  if (!isRealEnvValue(val)) return false;
  try {
    const u = new URL(val!.trim());
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

export const isSupabaseConfigured = Boolean(
  isValidHttpUrl(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    isRealEnvValue(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
);

export const isRazorpayConfigured = Boolean(isRealEnvValue(process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID));

export const navLinks = [
  { href: "/shop", label: "Shop" },
  { href: "/references", label: "Design Ideas" },
  { href: "/build-a-gift", label: "Build a Gift" },
  { href: "/custom-frame", label: "Custom Frame" },
  { href: "/about", label: "Our Story" },
  { href: "/track", label: "Track Order" },
];

export const occasions = [
  { slug: "birthday", label: "Birthday" },
  { slug: "anniversary", label: "Anniversary" },
  { slug: "wedding", label: "Wedding" },
  { slug: "baby", label: "Baby" },
  { slug: "festival", label: "Festival" },
  { slug: "corporate", label: "Corporate" },
] as const;

export const orderStatusLabels: Record<string, string> = {
  new: "Order received",
  making: "Making",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};
export const orderStatusFlow = ["new", "making", "out_for_delivery", "delivered"] as const;

export const paymentStatusLabels: Record<string, string> = {
  paid: "Paid",
  pending: "Pending",
  partly_paid: "Partly paid",
  failed: "Failed",
  whatsapp: "WhatsApp",
};

export interface TrustItem {
  text: string;
  iconName: "Sparkles" | "Truck" | "PenTool" | "Heart" | "PackageCheck";
}

export const heroTrustItems: TrustItem[] = [
  { text: "Made to order", iconName: "Sparkles" },
  { text: "Delivery across Kerala", iconName: "Truck" },
  { text: "Personal handwritten notes", iconName: "PenTool" },
];

export interface HeroCollageImage {
  src: string;
  alt: string;
  cellDesktop: string;
  cellMobile?: string;
  sizes: string;
  priority?: boolean;
}

export const heroCollageImages: HeroCollageImage[] = [
  {
    src: "/images/hero-gift-box.jpg",
    alt: "Ivory handmade gift box tied with jute twine",
    cellDesktop: "col-start-1 col-span-3 row-start-1 row-span-4",
    sizes: "(max-width: 1024px) 58vw, 30vw",
    priority: true,
  },
  {
    src: "/images/hero-photo-frame.jpg",
    alt: "Handmade wooden photo frame by Ivory",
    cellDesktop: "col-start-4 col-span-2 row-start-1 row-span-3",
    sizes: "(max-width: 1024px) 38vw, 20vw",
  },
  {
    src: "/images/hero-hamper.jpg",
    alt: "Ivory gift hamper with candle, chocolates and earrings",
    cellDesktop: "col-start-1 col-span-3 row-start-5 row-span-2",
    sizes: "(max-width: 1024px) 58vw, 30vw",
  },
  {
    src: "/images/hero-bouquet.jpg",
    alt: "Ivory flower bouquet wrapped in ivory paper",
    cellDesktop: "col-start-4 col-span-2 row-start-4 row-span-3",
    sizes: "(max-width: 1024px) 38vw, 20vw",
  },
];

export interface LoveNote {
  id: string;
  quote: string;
  customerName: string;
  city: string;
  instagramUrl: string;
  image?: string;
  imageAlt?: string;
  draft?: boolean;
}

export const loveNotes: LoveNote[] = [
  {
    id: "note-1",
    quote: "The personalized oak frame arrived today and it's even more breathtaking in person. You made our first anniversary truly memorable!",
    customerName: "Ananya",
    city: "Kochi",
    instagramUrl: "https://instagram.com/our_ivory",
    image: "/images/products/our-story-couple-frame.jpg",
    imageAlt: "Customer photo of personalized couple frame",
    draft: false,
  },
  {
    id: "note-2",
    quote: "TODO: replace - add customer review quote here",
    customerName: "TODO: Name",
    city: "Kozhikode",
    instagramUrl: "https://instagram.com/our_ivory",
    draft: true,
  },
  {
    id: "note-3",
    quote: "TODO: replace - add customer review quote here",
    customerName: "TODO: Name",
    city: "Trivandrum",
    instagramUrl: "https://instagram.com/our_ivory",
    draft: true,
  },
];
