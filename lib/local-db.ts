import type { Order, CartItem } from "@/types";
import type {
  DesignReference,
  Expense,
  ExpenseCategory,
  DefaultCostLine,
  OrderSource,
  PaymentMethod,
} from "@/types/references";

const DB_VERSION = 3;

const STORAGE_KEYS = {
  VERSION: "ivory_db_version",
  ORDERS: "ivory_local_orders",
  EXPENSES: "ivory_local_expenses",
  REFERENCES: "ivory_local_references",
  CATEGORIES: "ivory_expense_categories",
  SETTINGS: "ivory_admin_settings",
};

export const DEFAULT_EXPENSE_CATEGORIES: ExpenseCategory[] = [
  "Flowers",
  "Frame",
  "Printing",
  "Packaging",
  "Ribbon",
  "Chocolates",
  "Delivery",
  "Ads",
  "Other",
];

// ── Sample References (12 designs) ──────────────────────────────
export const SAMPLE_REFERENCES: DesignReference[] = [
  {
    id: "ref-1",
    title: "Botanical Pressed Wildflower Frame",
    slug: "botanical-pressed-wildflower-frame",
    category: "Frames",
    images: ["/images/products/botanical-pressed-leaf-frame.jpg"],
    imageAlt: "Natural oak frame with pressed wildflowers and double-glass mount",
    description: "Delicate pressed wild meadow flowers hand-arranged between two sheets of float glass in a solid natural oak frame. Perfect for nature lovers.",
    price: 1450,
    priceIsStarting: false,
    occasionTags: ["birthday", "anniversary", "wedding"],
    leadDays: 3,
    isActive: true,
    isFeatured: true,
    isPastOrder: false,
    sortOrder: 1,
    customisableFields: [
      { id: "f-names", name: "Names / Inscription", type: "text", required: false, placeholder: "e.g. Sarah & David" },
      { id: "f-date", name: "Special Date", type: "text", required: false, placeholder: "e.g. 14.02.2024" },
    ],
    defaultCost: [
      { id: "c-1", category: "Flowers", description: "Pressed wildflowers batch", amount: 250, quantity: 1 },
      { id: "c-2", category: "Frame", description: "Float glass oak frame 8x10", amount: 350, quantity: 1 },
      { id: "c-3", category: "Packaging", description: "Tissue and rigid kraft box", amount: 80, quantity: 1 },
    ],
  },
  {
    id: "ref-2",
    title: "Personalised First Anniversary Oak Frame",
    slug: "personalised-first-anniversary-oak-frame",
    category: "Frames",
    images: ["/images/products/our-story-couple-frame.jpg"],
    imageAlt: "Couple frame with printed photo and hand-lettered paper mount",
    description: "Commemorate your paper anniversary with your favourite wedding photo encased in a warm walnut moulding with elegant script typography.",
    price: 1850,
    priceIsStarting: true,
    occasionTags: ["anniversary", "wedding"],
    leadDays: 4,
    isActive: true,
    isFeatured: true,
    isPastOrder: true,
    sortOrder: 2,
    customisableFields: [
      { id: "f-couple-names", name: "Couple's Names", type: "text", required: true, placeholder: "e.g. Priya & Arjun" },
      { id: "f-photo", name: "Couple Photo", type: "photo", required: true },
      { id: "f-mat", name: "Mat Colour", type: "select", options: ["Warm Ivory", "Sage White", "Oatmeal Linen"], required: true },
    ],
    defaultCost: [
      { id: "c-4", category: "Frame", description: "Solid walnut frame A4", amount: 450, quantity: 1 },
      { id: "c-5", category: "Printing", description: "Fine art cotton rag print", amount: 160, quantity: 1 },
      { id: "c-6", category: "Packaging", description: "Luxury gift box with ribbon", amount: 120, quantity: 1 },
    ],
  },
  {
    id: "ref-3",
    title: "Little One Baby Milestone Frame",
    slug: "little-one-baby-milestone-frame",
    category: "Frames",
    images: ["/images/products/little-one-milestone-frame.jpg"],
    imageAlt: "White wooden frame with baby birth stats and soft pastel accents",
    description: "Welcome the arrival of a newborn with hand-stamped birth stats: date, birth time, weight and hospital tag keepsake pocket.",
    price: 1600,
    priceIsStarting: false,
    occasionTags: ["baby"],
    leadDays: 3,
    isActive: true,
    isFeatured: false,
    isPastOrder: true,
    sortOrder: 3,
    customisableFields: [
      { id: "f-baby-name", name: "Baby's Full Name", type: "text", required: true },
      { id: "f-birth-stats", name: "Birth Stats (Date, Time, Weight)", type: "text", required: true, placeholder: "e.g. 12 May 2024 · 3.2 kg · 8:15 AM" },
      { id: "f-baby-photo", name: "Baby Photo", type: "photo", required: false },
    ],
    defaultCost: [
      { id: "c-7", category: "Frame", description: "White ash wood frame", amount: 380, quantity: 1 },
      { id: "c-8", category: "Printing", description: "Archival matte photo print", amount: 120, quantity: 1 },
      { id: "c-9", category: "Packaging", description: "Baby-themed ribbon and kraft box", amount: 90, quantity: 1 },
    ],
  },
  {
    id: "ref-4",
    title: "Handcrafted Luxury Bridal Gift Hamper",
    slug: "handcrafted-luxury-bridal-gift-hamper",
    category: "Hampers",
    images: ["/images/products/celebration-hamper.jpg"],
    imageAlt: "Woven basket filled with luxury scented candles, dried blooms and keepsake journal",
    description: "A breathtaking bridal keepsake hamper featuring artisanal soy wax candles, preserved garden roses, Belgian truffles and personalized satin sleep mask.",
    price: 3499,
    priceIsStarting: true,
    occasionTags: ["wedding"],
    leadDays: 5,
    isActive: true,
    isFeatured: true,
    isPastOrder: true,
    sortOrder: 4,
    customisableFields: [
      { id: "f-bride-name", name: "Bride's Name", type: "text", required: true },
      { id: "f-ribbon-shade", name: "Silk Ribbon Shade", type: "select", options: ["Ivory Champagne", "Sage Green", "Dusty Rose"], required: true },
      { id: "f-gift-card", name: "Personalised Letter", type: "text", required: false, placeholder: "Words of love from you..." },
    ],
    defaultCost: [
      { id: "c-10", category: "Flowers", description: "Preserved rose and baby's breath", amount: 450, quantity: 1 },
      { id: "c-11", category: "Packaging", description: "Handwoven basket and shredded kraft", amount: 380, quantity: 1 },
      { id: "c-12", category: "Chocolates", description: "Artisan Belgian chocolates box", amount: 320, quantity: 1 },
      { id: "c-13", category: "Ribbon", description: "Pure silk raw edge ribbon 3m", amount: 140, quantity: 1 },
    ],
  },
  {
    id: "ref-5",
    title: "Bespoke Wooden Memory Trunk",
    slug: "bespoke-wooden-memory-trunk",
    category: "Gifts",
    images: ["/images/products/ivory-signature-gift-box.jpg"],
    imageAlt: "Teak finish wooden trunk with engraved brass latch and velvet lining",
    description: "Vintage-inspired handmade wooden trunk crafted from reclaimed pinewood, ideal for preserving letters, Polaroids and sentimental souvenirs.",
    price: null, // Price on request
    priceIsStarting: false,
    occasionTags: ["wedding", "anniversary", "corporate"],
    leadDays: 7,
    isActive: true,
    isFeatured: true,
    isPastOrder: false,
    sortOrder: 5,
    customisableFields: [
      { id: "f-trunk-size", name: "Desired Dimensions", type: "select", options: ["Medium (10x8x5 in)", "Large (14x10x6 in)", "Grand (18x12x8 in)"], required: true },
      { id: "f-engraving", name: "Brass Plate Engraving", type: "text", required: true, placeholder: "Family name or initials" },
    ],
    defaultCost: [
      { id: "c-14", category: "Frame", description: "Carpentry pine box construction", amount: 800, quantity: 1 },
      { id: "c-15", category: "Packaging", description: "Velvet interior lining and brass hinges", amount: 350, quantity: 1 },
    ],
  },
  {
    id: "ref-6",
    title: "Eucalyptus & Baby's Breath Glass Frame",
    slug: "eucalyptus-babys-breath-glass-frame",
    category: "Frames",
    images: ["/images/studio/studio-framing-photo.jpg"],
    imageAlt: "Brass metal-edged floating glass frame with dried eucalyptus foliage",
    description: "Airy, modern and timeless. Preserved silver dollar eucalyptus leaves suspended in clear glass with subtle matte black hardware.",
    price: 1250,
    priceIsStarting: false,
    occasionTags: ["birthday", "corporate"],
    leadDays: 2,
    isActive: true,
    isFeatured: false,
    isPastOrder: false,
    sortOrder: 6,
    customisableFields: [
      { id: "f-quote", name: "Custom Calligraphy Quote", type: "text", required: false, placeholder: "e.g. In wildness is preservation" },
    ],
    defaultCost: [
      { id: "c-16", category: "Flowers", description: "Eucalyptus stems", amount: 150, quantity: 1 },
      { id: "c-17", category: "Frame", description: "Double glass brass frame", amount: 400, quantity: 1 },
      { id: "c-18", category: "Packaging", description: "Protective foam and paper wrap", amount: 60, quantity: 1 },
    ],
  },
  {
    id: "ref-7",
    title: "Artisan Chocolate & Coffee Hamper",
    slug: "artisan-chocolate-coffee-hamper",
    category: "Hampers",
    images: ["/images/products/bubble-soy-candle.jpg"],
    imageAlt: "Earthy kraft hamper with single-origin coffee beans and dark chocolate bars",
    description: "Wayanad single-estate roasted coffee beans paired with single-origin bean-to-bar dark chocolates and handmade stoneware mug.",
    price: 2199,
    priceIsStarting: false,
    occasionTags: ["birthday", "corporate", "festival"],
    leadDays: 2,
    isActive: true,
    isFeatured: false,
    isPastOrder: true,
    sortOrder: 7,
    customisableFields: [
      { id: "f-roast", name: "Coffee Roast", type: "select", options: ["Medium Roast (Floral & Nutty)", "Dark Roast (Chocolatey)", "Whole Beans"], required: true },
      { id: "f-card-msg", name: "Greeting Card Message", type: "text", required: false },
    ],
    defaultCost: [
      { id: "c-19", category: "Chocolates", description: "Craft chocolate bars x2", amount: 350, quantity: 1 },
      { id: "c-20", category: "Other", description: "Wayanad estate coffee 250g", amount: 280, quantity: 1 },
      { id: "c-21", category: "Packaging", description: "Kraft box and jute twine", amount: 110, quantity: 1 },
    ],
  },
  {
    id: "ref-8",
    title: "Preserved Crimson Rose Keepsake Dome",
    slug: "preserved-crimson-rose-keepsake-dome",
    category: "Gifts",
    images: ["/images/products/dried-babys-breath-bouquet.jpg"],
    imageAlt: "Glass cloche dome housing a deep crimson everlasting rose with fairy lights",
    description: "Inspired by fairytale romance. A 100% natural rose treated to last for over 3 years without water, enclosed in hand-blown glass atop a pine base.",
    price: 1950,
    priceIsStarting: false,
    occasionTags: ["anniversary", "birthday"],
    leadDays: 3,
    isActive: true,
    isFeatured: true,
    isPastOrder: false,
    sortOrder: 8,
    customisableFields: [
      { id: "f-rose-color", name: "Rose Colour", type: "select", options: ["Crimson Red", "Champagne Cream", "Midnight Blue"], required: true },
      { id: "f-dome-engrave", name: "Wooden Base Inscription", type: "text", required: false, placeholder: "e.g. Always & Forever" },
    ],
    defaultCost: [
      { id: "c-22", category: "Flowers", description: "Grade-A preserved Ecuadorian rose", amount: 480, quantity: 1 },
      { id: "c-23", category: "Frame", description: "Glass cloche dome with wooden base", amount: 390, quantity: 1 },
      { id: "c-24", category: "Packaging", description: "Satin lined protective carry gift box", amount: 150, quantity: 1 },
    ],
  },
  {
    id: "ref-9",
    title: "Custom Polaroid Collage Wall Grid",
    slug: "custom-polaroid-collage-wall-grid",
    category: "Frames",
    images: ["/images/products/linen-keepsake-pouch.jpg"],
    imageAlt: "Large black frame featuring a grid of 12 square customer memories",
    description: "Your best travels, family memories or year-in-review turned into retro bordered prints, precisely mounted in an expansive 16x20 inch frame.",
    price: 2400,
    priceIsStarting: true,
    occasionTags: ["anniversary", "birthday", "wedding"],
    leadDays: 4,
    isActive: true,
    isFeatured: false,
    isPastOrder: true,
    sortOrder: 9,
    customisableFields: [
      { id: "f-grid-size", name: "Grid Arrangement", type: "select", options: ["9 Photos (3x3)", "12 Photos (4x3)", "16 Photos (4x4)"], required: true },
      { id: "f-heading", name: "Bottom Mat Heading", type: "text", required: false, placeholder: "e.g. Our Favourite Days 2024" },
    ],
    defaultCost: [
      { id: "c-25", category: "Frame", description: "Large 16x20 wood frame with multi-cut mat", amount: 650, quantity: 1 },
      { id: "c-26", category: "Printing", description: "12x high-gloss square prints", amount: 240, quantity: 1 },
      { id: "c-27", category: "Packaging", description: "Bubble corners and corrugated mailer", amount: 140, quantity: 1 },
    ],
  },
  {
    id: "ref-10",
    title: "Hand-poured Botanical Candle & Match Set",
    slug: "hand-poured-botanical-candle-match-set",
    category: "Gifts",
    images: ["/images/studio/studio-packing-hamper.jpg"],
    imageAlt: "Amber glass jar candle with pressed florals inside wax and apothecary matches",
    description: "Pure soy wax infused with French lavender, bergamot and cedarwood, adorned with dried botanical petals and paired with luxury glass apothecary matches.",
    price: 890,
    priceIsStarting: false,
    occasionTags: ["birthday", "corporate", "festival"],
    leadDays: 2,
    isActive: true,
    isFeatured: false,
    isPastOrder: false,
    sortOrder: 10,
    customisableFields: [
      { id: "f-fragrance", name: "Scent Blend", type: "select", options: ["Lavender & Bergamot", "Warm Vanilla & Cardamom", "White Tea & Jasmine"], required: true },
      { id: "f-label", name: "Custom Jar Label Text", type: "text", required: false, placeholder: "e.g. Happy 30th Birthday Maya" },
    ],
    defaultCost: [
      { id: "c-28", category: "Other", description: "Soy wax, essential oils & amber jar", amount: 210, quantity: 1 },
      { id: "c-29", category: "Packaging", description: "Cotton pouch and kraft mailer", amount: 70, quantity: 1 },
    ],
  },
  {
    id: "ref-11",
    title: "Heirloom Family Name Brass Plaque Frame",
    slug: "heirloom-family-name-brass-plaque-frame",
    category: "Frames",
    images: ["/images/studio/studio-tying-ribbon.jpg"],
    imageAlt: "Classic dark walnut frame with an engraved brass dedication plaque",
    description: "A generational statement piece. Solid aged teak frame with deep bevel mount and custom engraved brushed brass plaque celebrating your home or family.",
    price: 2800,
    priceIsStarting: true,
    occasionTags: ["anniversary", "wedding"],
    leadDays: 5,
    isActive: true,
    isFeatured: true,
    isPastOrder: true,
    sortOrder: 11,
    customisableFields: [
      { id: "f-family-name", name: "Family Surname / House Name", type: "text", required: true, placeholder: "e.g. The Kurian Residence" },
      { id: "f-established-year", name: "Established Year", type: "text", required: true, placeholder: "e.g. Est. 1998" },
      { id: "f-main-photo", name: "Family Portrait Photo", type: "photo", required: true },
    ],
    defaultCost: [
      { id: "c-30", category: "Frame", description: "Solid teak custom moulding", amount: 750, quantity: 1 },
      { id: "c-31", category: "Printing", description: "Archival pigment portrait print", amount: 220, quantity: 1 },
      { id: "c-32", category: "Other", description: "Laser-engraved brass plate", amount: 260, quantity: 1 },
    ],
  },
  {
    id: "ref-12",
    title: "Festive Kerala Celebration Sweets Hamper",
    slug: "festive-kerala-celebration-sweets-hamper",
    category: "Hampers",
    images: ["/images/studio/studio-worktable-flatlay.jpg"],
    imageAlt: "Brass uri pot with traditional and contemporary handmade sweets and clay lamp",
    description: "Curated festive elegance featuring handmade cashew halwa, Kerala banana chips coated in organic jaggery, brass diya and fragrant jasmine sachet.",
    price: null, // Price on request
    priceIsStarting: false,
    occasionTags: ["festival", "corporate"],
    leadDays: 4,
    isActive: true,
    isFeatured: false,
    isPastOrder: false,
    sortOrder: 12,
    customisableFields: [
      { id: "f-hamper-tier", name: "Hamper Size", type: "select", options: ["Standard (4 treats + Brass Diya)", "Grand (7 treats + Bell Metal Urli)"], required: true },
      { id: "f-corporate-card", name: "Custom Card / Logo Print", type: "text", required: false, placeholder: "Enter brand or greeting text" },
    ],
    defaultCost: [
      { id: "c-33", category: "Chocolates", description: "Traditional halwa and gourmet treats", amount: 550, quantity: 1 },
      { id: "c-34", category: "Packaging", description: "Brass uri / cane basket and festive wrapping", amount: 450, quantity: 1 },
    ],
  },
];

// ── Sample Orders (11 orders) ──────────────────────────────────
export const SAMPLE_ORDERS: Order[] = [
  {
    id: "ord-sample-1",
    order_code: "IV-749102",
    customer_name: "Ananya Menon",
    customer_phone: "9847123456",
    customer_email: "ananya.menon@example.com",
    address_line: "Flat 4B, Skyline Riverdale, Edappally",
    city: "Kochi",
    pincode: "682024",
    delivery_date: "2026-11-20",
    time_slot: "10 AM – 1 PM",
    subtotal: 1850,
    delivery_fee: 0,
    total: 1850,
    payment_method: "Razorpay",
    payment_status: "paid",
    order_status: "making",
    gift_message: "Happy 1st anniversary my love! Here's to forever.",
    source: "Website",
    is_sample: true,
    created_at: "2026-11-15T09:30:00Z",
    internal_notes: "Customer asked for extra careful bubble wrapping and a discreet delivery box.",
    status_history: [
      { status: "new", timestamp: "2026-11-15T09:30:00Z", note: "Order received via Website" },
      { status: "making", timestamp: "2026-11-16T11:00:00Z", note: "Crafting walnut frame moulding" },
    ],
    items: [
      {
        kind: "reference",
        key: "line-1",
        referenceId: "ref-2",
        slug: "personalised-first-anniversary-oak-frame",
        name: "Personalised First Anniversary Oak Frame",
        image: "/images/products/couple-frame-1.jpg",
        unitPrice: 1850,
        quantity: 1,
        customValues: {
          "Couple's Names": "Ananya & Rohan",
          "Mat Colour": "Warm Ivory",
        },
        notes: "Please write date 18th Nov in small lettering at the bottom corner",
      },
    ],
  },
  {
    id: "ord-sample-2",
    order_code: "IV-628193",
    customer_name: "Rahul Nair",
    customer_phone: "9446987654",
    customer_email: "rahul.nair@example.com",
    address_line: "House #12, Rose Gardens, Panampilly Nagar",
    city: "Kochi",
    pincode: "682036",
    delivery_date: "2026-11-24",
    time_slot: "4 PM – 7 PM",
    subtotal: 3499,
    delivery_fee: 0,
    total: 3499,
    payment_method: "UPI",
    payment_status: "paid",
    order_status: "out_for_delivery",
    gift_message: "Wishing you a lifetime of joy together! From Nair family.",
    source: "Instagram",
    is_sample: true,
    created_at: "2026-11-18T14:15:00Z",
    internal_notes: "Delivery boy informed - gate passcode is #1204.",
    status_history: [
      { status: "new", timestamp: "2026-11-18T14:15:00Z", note: "Order confirmed over Instagram DM" },
      { status: "making", timestamp: "2026-11-19T10:00:00Z", note: "Packing luxury bridal hamper" },
      { status: "out_for_delivery", timestamp: "2026-11-24T15:30:00Z", note: "Handed over to studio rider" },
    ],
    items: [
      {
        kind: "reference",
        key: "line-2",
        referenceId: "ref-4",
        slug: "handcrafted-luxury-bridal-gift-hamper",
        name: "Handcrafted Luxury Bridal Gift Hamper",
        image: "/images/products/wedding-hamper-1.jpg",
        unitPrice: 3499,
        quantity: 1,
        customValues: {
          "Bride's Name": "Devika",
          "Silk Ribbon Shade": "Sage Green",
        },
      },
    ],
  },
  {
    id: "ord-sample-3",
    order_code: "IV-551042",
    customer_name: "Priya Kurian",
    customer_phone: "9895112233",
    customer_email: "priya.k@example.com",
    address_line: "Kurian Villa, Near St. Mary's Church, Thevara",
    city: "Kochi",
    pincode: "682013",
    delivery_date: "2026-11-27",
    time_slot: "1 PM – 4 PM",
    subtotal: 1600,
    delivery_fee: 0,
    total: 1600,
    payment_method: "WhatsApp",
    payment_status: "paid",
    order_status: "making",
    gift_message: "Welcome baby Zoya! Lots of cuddles.",
    source: "WhatsApp",
    is_sample: true,
    created_at: "2026-11-22T11:00:00Z",
    internal_notes: "Include ivory keepsake greeting card.",
    status_history: [
      { status: "new", timestamp: "2026-11-22T11:00:00Z", note: "Order initiated on WhatsApp" },
      { status: "making", timestamp: "2026-11-26T09:00:00Z", note: "Hand-stamping birth stats" },
    ],
    items: [
      {
        kind: "reference",
        key: "line-3",
        referenceId: "ref-3",
        slug: "little-one-baby-milestone-frame",
        name: "Little One Baby Milestone Frame",
        image: "/images/products/baby-frame-1.jpg",
        unitPrice: 1600,
        quantity: 1,
        customValues: {
          "Baby's Full Name": "Zoya Maria Mathew",
          "Birth Stats": "20 Nov 2026 · 3.1 kg · 10:45 AM",
        },
      },
    ],
  },
  {
    id: "ord-sample-4",
    order_code: "IV-492817",
    customer_name: "Siddharth Varma",
    customer_phone: "9746334455",
    address_line: "Varma Bhavan, Hill Palace Road, Tripunithura",
    city: "Kochi",
    pincode: "682301",
    delivery_date: "2026-11-28",
    time_slot: "10 AM – 1 PM",
    subtotal: 1450,
    delivery_fee: 0,
    total: 1450,
    payment_method: "Cash",
    payment_status: "pending",
    order_status: "new",
    gift_message: "Happy Birthday Mom! From Sid.",
    source: "Walk-in",
    is_sample: true,
    created_at: "2026-11-25T16:20:00Z",
    status_history: [
      { status: "new", timestamp: "2026-11-25T16:20:00Z", note: "Walked into studio" },
    ],
    items: [
      {
        kind: "reference",
        key: "line-4",
        referenceId: "ref-1",
        slug: "botanical-pressed-wildflower-frame",
        name: "Botanical Pressed Wildflower Frame",
        image: "/images/products/botanical-frame-1.jpg",
        unitPrice: 1450,
        quantity: 1,
        customValues: {
          "Names / Inscription": "For Amma, with all our love",
        },
      },
    ],
  },
  {
    id: "ord-sample-5",
    order_code: "IV-381904",
    customer_name: "Meera Thomas",
    customer_phone: "9946778899",
    customer_email: "meera.thomas@example.com",
    address_line: "Thomas Retreat, Kakkanad West",
    city: "Kochi",
    pincode: "682030",
    delivery_date: "2026-11-29",
    time_slot: "4 PM – 7 PM",
    subtotal: 1950,
    delivery_fee: 0,
    total: 1950,
    payment_method: "Razorpay",
    payment_status: "paid",
    order_status: "new",
    source: "Website",
    is_sample: true,
    created_at: "2026-11-26T18:05:00Z",
    status_history: [
      { status: "new", timestamp: "2026-11-26T18:05:00Z", note: "Online payment confirmed" },
    ],
    items: [
      {
        kind: "reference",
        key: "line-5",
        referenceId: "ref-8",
        slug: "preserved-crimson-rose-keepsake-dome",
        name: "Preserved Crimson Rose Keepsake Dome",
        image: "/images/products/rose-dome-1.jpg",
        unitPrice: 1950,
        quantity: 1,
        customValues: {
          "Rose Colour": "Crimson Red",
          "Wooden Base Inscription": "Cherished Always",
        },
      },
    ],
  },
  {
    id: "ord-sample-frame",
    order_code: "IV-712903",
    customer_name: "Rhea & Kevin",
    customer_phone: "9847554433",
    customer_email: "kevin.rhea@example.com",
    address_line: "Skyline Topaz, Marine Drive",
    city: "Kochi",
    pincode: "682031",
    delivery_date: "2026-12-04",
    time_slot: "1 PM – 4 PM",
    subtotal: 1650,
    delivery_fee: 0,
    total: 1650,
    payment_method: "UPI",
    payment_status: "partly_paid",
    amount_paid: 1000,
    order_status: "new",
    gift_message: "Our favourite beach sunset in Varkala",
    source: "Website",
    is_sample: true,
    created_at: "2026-11-26T11:30:00Z",
    status_history: [
      { status: "new", timestamp: "2026-11-26T11:30:00Z", note: "Order placed online, partial advance paid" },
    ],
    items: [
      {
        kind: "frame",
        key: "line-frame-1",
        name: "Custom Memory Frame",
        quantity: 1,
        unitPrice: 1650,
        sizeId: "size-8x10",
        sizeLabel: "8×10 in",
        orientation: "portrait",
        styleId: "style-teak",
        styleName: "Warm Teak Wood",
        mat: true,
        engraving: "Varkala Sunset · Nov 2026",
        crop: { x: 10, y: 10, width: 800, height: 1000, rotation: 0, zoom: 1 },
        originalUrl: "/images/hero-photo-frame.jpg",
        previewUrl: "/images/hero-photo-frame.jpg",
        effectiveDpi: 300,
      },
    ],
  },
  {
    id: "ord-sample-gift",
    order_code: "IV-882319",
    customer_name: "Divya Nambiar",
    customer_phone: "9895009988",
    address_line: "Nambiar House, Cherooty Road",
    city: "Kozhikode",
    pincode: "673001",
    delivery_date: "2026-12-08",
    time_slot: "10 AM – 1 PM",
    subtotal: 2199,
    delivery_fee: 80,
    total: 2279,
    payment_method: "Razorpay",
    payment_status: "paid",
    order_status: "new",
    gift_message: "Happy birthday sweet sister! Love you tons.",
    source: "Website",
    is_sample: true,
    created_at: "2026-11-27T08:00:00Z",
    status_history: [
      { status: "new", timestamp: "2026-11-27T08:00:00Z", note: "Gift builder order received" },
    ],
    items: [
      {
        kind: "gift",
        key: "line-gift-1",
        name: "Curated Gift Box",
        quantity: 1,
        unitPrice: 2199,
        boxId: "box-craft",
        boxName: "Rigid Kraft Keepsake Box",
        boxColor: "Warm Cream",
        ribbonColor: "Sage Satin",
        fillerColor: "Natural Shred",
        note: "Handmade with warmth for Divya",
        previewUrl: "/images/hero-hamper.jpg",
        items: [
          { id: "gi-1", name: "Artisanal Bubble Candle", price: 450 },
          { id: "gi-2", name: "Single Origin Chocolates", price: 350 },
          { id: "gi-3", name: "Dried Flower Posy", price: 550 },
          { id: "gi-4", name: "Handwritten Calligraphy Card", price: 150 },
        ],
      },
    ],
  },
  {
    id: "ord-sample-6",
    order_code: "IV-294810",
    customer_name: "Dr. Arun George",
    customer_phone: "9846001122",
    address_line: "Aster Medcity Quarters, Cheranallur",
    city: "Kochi",
    pincode: "682027",
    delivery_date: "2026-10-18",
    time_slot: "10 AM – 1 PM",
    subtotal: 2800,
    delivery_fee: 0,
    total: 2800,
    payment_method: "UPI",
    payment_status: "paid",
    order_status: "delivered",
    gift_message: "Silver Jubilee greetings to dear Chettan and Chechi!",
    source: "WhatsApp",
    is_sample: true,
    created_at: "2026-10-12T10:00:00Z",
    items: [
      {
        kind: "reference",
        key: "line-6",
        referenceId: "ref-11",
        slug: "heirloom-family-name-brass-plaque-frame",
        name: "Heirloom Family Name Brass Plaque Frame",
        image: "/images/products/heirloom-brass-frame-1.jpg",
        unitPrice: 2800,
        quantity: 1,
        customValues: {
          "Family Surname": "The George Residence",
          "Established Year": "Est. 2001",
        },
      },
    ],
  },
  {
    id: "ord-sample-7",
    order_code: "IV-184729",
    customer_name: "Sneha Balakrishnan",
    customer_phone: "9895223344",
    address_line: "Plot 45, Jawahar Nagar, Kadavanthra",
    city: "Kochi",
    pincode: "682020",
    delivery_date: "2026-10-25",
    time_slot: "1 PM – 4 PM",
    subtotal: 2199,
    delivery_fee: 0,
    total: 2199,
    payment_method: "Razorpay",
    payment_status: "paid",
    order_status: "delivered",
    source: "Website",
    is_sample: true,
    created_at: "2026-10-20T12:40:00Z",
    items: [
      {
        kind: "reference",
        key: "line-7",
        referenceId: "ref-7",
        slug: "artisan-chocolate-coffee-hamper",
        name: "Artisan Chocolate & Coffee Hamper",
        image: "/images/products/choc-coffee-hamper-1.jpg",
        unitPrice: 2199,
        quantity: 1,
        customValues: {
          "Coffee Roast": "Medium Roast (Floral & Nutty)",
        },
      },
    ],
  },
  {
    id: "ord-sample-8",
    order_code: "IV-948172",
    customer_name: "Kavitha Ramesh",
    customer_phone: "9745889900",
    address_line: "Aluva Palace Road, Aluva",
    city: "Ernakulam",
    pincode: "683101",
    delivery_date: "2026-09-14",
    time_slot: "10 AM – 1 PM",
    subtotal: 1250,
    delivery_fee: 80,
    total: 1330,
    payment_method: "UPI",
    payment_status: "paid",
    order_status: "delivered",
    source: "Instagram",
    is_sample: true,
    created_at: "2026-09-10T15:20:00Z",
    items: [
      {
        kind: "reference",
        key: "line-8",
        referenceId: "ref-6",
        slug: "eucalyptus-babys-breath-glass-frame",
        name: "Eucalyptus & Baby's Breath Glass Frame",
        image: "/images/products/botanical-frame-2.jpg",
        unitPrice: 1250,
        quantity: 1,
      },
    ],
  },
  {
    id: "ord-sample-9",
    order_code: "IV-837105",
    customer_name: "Mathew Joseph",
    customer_phone: "9846332211",
    address_line: "Kaloor Stadium Link Rd",
    city: "Kochi",
    pincode: "682017",
    delivery_date: "2026-09-22",
    time_slot: "4 PM – 7 PM",
    subtotal: 1450,
    delivery_fee: 0,
    total: 1450,
    payment_method: "Cash",
    payment_status: "failed",
    order_status: "cancelled",
    source: "Walk-in",
    is_sample: true,
    created_at: "2026-09-18T10:15:00Z",
    items: [
      {
        kind: "reference",
        key: "line-9",
        referenceId: "ref-1",
        slug: "botanical-pressed-wildflower-frame",
        name: "Botanical Pressed Wildflower Frame",
        image: "/images/products/botanical-frame-1.jpg",
        unitPrice: 1450,
        quantity: 1,
      },
    ],
  },
];

// ── Sample Expenses ───────────────────────────────────────────
export const SAMPLE_EXPENSES: Expense[] = [
  // Expenses for ord-sample-1 (Ananya - ₹1850 total) -> cost ~₹730, profit ~₹1120
  { id: "exp-1", orderId: "ord-sample-1", category: "Frame", description: "Solid walnut frame A4", amount: 450, quantity: 1, spentOn: "2026-11-16", createdAt: "2026-11-16T10:00:00Z" },
  { id: "exp-2", orderId: "ord-sample-1", category: "Printing", description: "Cotton rag archival print", amount: 160, quantity: 1, spentOn: "2026-11-16", createdAt: "2026-11-16T11:00:00Z" },
  { id: "exp-3", orderId: "ord-sample-1", category: "Packaging", description: "Luxury gift box with ribbon", amount: 120, quantity: 1, spentOn: "2026-11-17", createdAt: "2026-11-17T09:00:00Z" },

  // Expenses for ord-sample-2 (Rahul - ₹3499 total) -> cost ~₹1290, profit ~₹2209
  { id: "exp-4", orderId: "ord-sample-2", category: "Flowers", description: "Preserved garden roses batch", amount: 450, quantity: 1, spentOn: "2026-11-19", createdAt: "2026-11-19T10:00:00Z" },
  { id: "exp-5", orderId: "ord-sample-2", category: "Packaging", description: "Handwoven basket and shredded kraft", amount: 380, quantity: 1, spentOn: "2026-11-19", createdAt: "2026-11-19T10:30:00Z" },
  { id: "exp-6", orderId: "ord-sample-2", category: "Chocolates", description: "Belgian truffles box", amount: 320, quantity: 1, spentOn: "2026-11-20", createdAt: "2026-11-20T12:00:00Z" },
  { id: "exp-7", orderId: "ord-sample-2", category: "Ribbon", description: "Sage silk ribbon 3m", amount: 140, quantity: 1, spentOn: "2026-11-20", createdAt: "2026-11-20T12:30:00Z" },

  // Expenses for ord-sample-3 (Priya - ₹1600 total) -> cost ~₹590, profit ~₹1010
  { id: "exp-8", orderId: "ord-sample-3", category: "Frame", description: "White ash wood frame 8x10", amount: 380, quantity: 1, spentOn: "2026-11-23", createdAt: "2026-11-23T10:00:00Z" },
  { id: "exp-9", orderId: "ord-sample-3", category: "Printing", description: "Archival matte photo print", amount: 120, quantity: 1, spentOn: "2026-11-23", createdAt: "2026-11-23T11:00:00Z" },
  { id: "exp-10", orderId: "ord-sample-3", category: "Packaging", description: "Baby ribbon and kraft box", amount: 90, quantity: 1, spentOn: "2026-11-24", createdAt: "2026-11-24T09:00:00Z" },

  // Expenses for ord-sample-4 (Siddharth - ₹1450 total) -> cost ~₹680, profit ~₹770
  { id: "exp-11", orderId: "ord-sample-4", category: "Flowers", description: "Pressed wildflowers batch", amount: 250, quantity: 1, spentOn: "2026-11-26", createdAt: "2026-11-26T10:00:00Z" },
  { id: "exp-12", orderId: "ord-sample-4", category: "Frame", description: "Float glass oak frame", amount: 350, quantity: 1, spentOn: "2026-11-26", createdAt: "2026-11-26T11:00:00Z" },
  { id: "exp-13", orderId: "ord-sample-4", category: "Packaging", description: "Tissue and rigid kraft box", amount: 80, quantity: 1, spentOn: "2026-11-26", createdAt: "2026-11-26T14:00:00Z" },

  // Expenses for ord-sample-6 (Dr. Arun - ₹2800 total) -> cost ~₹1230, profit ~₹1570
  { id: "exp-14", orderId: "ord-sample-6", category: "Frame", description: "Teak wood custom moulding", amount: 750, quantity: 1, spentOn: "2026-10-13", createdAt: "2026-10-13T10:00:00Z" },
  { id: "exp-15", orderId: "ord-sample-6", category: "Printing", description: "Portrait pigment print", amount: 220, quantity: 1, spentOn: "2026-10-13", createdAt: "2026-10-13T14:00:00Z" },
  { id: "exp-16", orderId: "ord-sample-6", category: "Other", description: "Engraved brass plate", amount: 260, quantity: 1, spentOn: "2026-10-14", createdAt: "2026-10-14T11:00:00Z" },

  // General studio expenses
  { id: "exp-gen-1", orderId: null, category: "Ads", description: "Instagram Autumn campaign ads", amount: 1500, quantity: 1, spentOn: "2026-11-10", createdAt: "2026-11-10T12:00:00Z" },
  { id: "exp-gen-2", orderId: null, category: "Packaging", description: "Bulk kraft bubble mailers (pack of 100)", amount: 850, quantity: 1, spentOn: "2026-11-05", createdAt: "2026-11-05T09:00:00Z" },
  { id: "exp-gen-3", orderId: null, category: "Ribbon", description: "Assorted satin & cotton ribbon spools", amount: 620, quantity: 1, spentOn: "2026-10-02", createdAt: "2026-10-02T15:00:00Z" },
  { id: "exp-gen-4", orderId: null, category: "Ads", description: "Meta sponsored story promotion", amount: 1200, quantity: 1, spentOn: "2026-10-15", createdAt: "2026-10-15T10:00:00Z" },
];

// Helper to safely write to localStorage with quota handling
function safeSetItem(key: string, value: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, value);
  } catch (err: unknown) {
    if (
      err instanceof DOMException &&
      (err.name === "QuotaExceededError" ||
        err.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
        err.code === 22)
    ) {
      throw new Error("Storage full, export a backup and remove old photos");
    }
    throw err;
  }
}

// ── Migration & Initialisation ─────────────────────────────────
export function initLocalDb(): void {
  if (typeof window === "undefined") return;

  const currentVer = parseInt(localStorage.getItem(STORAGE_KEYS.VERSION) || "0", 10);
  if (currentVer < DB_VERSION) {
    // If version bumped, ensure fresh sample data is seeded
    if (currentVer < 3) {
      safeSetItem(STORAGE_KEYS.ORDERS, JSON.stringify(SAMPLE_ORDERS));
      safeSetItem(STORAGE_KEYS.EXPENSES, JSON.stringify(SAMPLE_EXPENSES));
    } else {
      if (!localStorage.getItem(STORAGE_KEYS.ORDERS)) {
        safeSetItem(STORAGE_KEYS.ORDERS, JSON.stringify(SAMPLE_ORDERS));
      }
      if (!localStorage.getItem(STORAGE_KEYS.EXPENSES)) {
        safeSetItem(STORAGE_KEYS.EXPENSES, JSON.stringify(SAMPLE_EXPENSES));
      }
    }
    if (!localStorage.getItem(STORAGE_KEYS.REFERENCES)) {
      safeSetItem(STORAGE_KEYS.REFERENCES, JSON.stringify(SAMPLE_REFERENCES));
    }
    if (!localStorage.getItem(STORAGE_KEYS.CATEGORIES)) {
      safeSetItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(DEFAULT_EXPENSE_CATEGORIES));
    }
    safeSetItem(STORAGE_KEYS.VERSION, DB_VERSION.toString());
  }
}

// ── Orders API ─────────────────────────────────────────────────
export function listOrders(): Order[] {
  if (typeof window === "undefined") return SAMPLE_ORDERS;
  initLocalDb();
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ORDERS);
    return raw ? JSON.parse(raw) : SAMPLE_ORDERS;
  } catch {
    return SAMPLE_ORDERS;
  }
}

export function getOrder(idOrCode: string): Order | undefined {
  if (!idOrCode) return undefined;
  const orders = listOrders();
  const clean = idOrCode.trim().toLowerCase();
  return orders.find(
    (o) =>
      o.id.toLowerCase() === clean ||
      o.order_code.toLowerCase() === clean ||
      o.order_code.toLowerCase().replace("#", "") === clean.replace("#", "")
  );
}

export function duplicateOrder(source: Order): Order {
  const randomSuffix = Math.floor(100000 + Math.random() * 900000).toString();
  const now = new Date().toISOString();
  const newOrder: Order = {
    ...source,
    id: "ord-" + Math.random().toString(36).slice(2, 9),
    order_code: "IV-" + randomSuffix,
    created_at: now,
    order_status: "new",
    payment_status: "pending",
    amount_paid: 0,
    is_sample: false,
    status_history: [
      {
        status: "new",
        timestamp: now,
        note: `Duplicated from #${source.order_code}`,
      },
    ],
  };
  return saveOrder(newOrder);
}

export function saveOrder(order: Order): Order {
  if (typeof window === "undefined") return order;
  initLocalDb();
  const orders = listOrders();
  const existingIdx = orders.findIndex((o) => o.id === order.id || o.order_code === order.order_code);

  const isNew = existingIdx < 0;
  if (isNew) {
    if (!order.status_history || order.status_history.length === 0) {
      order.status_history = [
        {
          status: order.order_status || "new",
          timestamp: order.created_at || new Date().toISOString(),
          note: "Order created",
        },
      ];
    }
    orders.unshift(order);
  } else {
    const prev = orders[existingIdx];
    if (prev.order_status !== order.order_status) {
      const history = order.status_history ? [...order.status_history] : [];
      history.push({
        status: order.order_status,
        timestamp: new Date().toISOString(),
        note: `Status updated to ${order.order_status}`,
      });
      order.status_history = history;
    }
    orders[existingIdx] = order;
  }

  safeSetItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));

  // If this is a new order, auto-populate initial expense lines from items with defaultCost
  if (isNew && order.items && order.items.length > 0) {
    autoAddDefaultExpensesForOrder(order);
  }

  return order;
}

export function deleteOrder(id: string): void {
  if (typeof window === "undefined") return;
  initLocalDb();
  const orders = listOrders().filter((o) => o.id !== id && o.order_code !== id);
  safeSetItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));

  // Also remove expenses associated with this order
  const expenses = listExpenses().filter((e) => e.orderId !== id);
  safeSetItem(STORAGE_KEYS.EXPENSES, JSON.stringify(expenses));
}

// ── Expenses API ───────────────────────────────────────────────
export function listExpenses(orderId?: string | null): Expense[] {
  if (typeof window === "undefined") return SAMPLE_EXPENSES;
  initLocalDb();
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.EXPENSES);
    const all: Expense[] = raw ? JSON.parse(raw) : SAMPLE_EXPENSES;
    if (orderId === undefined) return all;
    if (orderId === null) return all.filter((e) => !e.orderId);
    return all.filter((e) => e.orderId === orderId);
  } catch {
    return SAMPLE_EXPENSES;
  }
}

export function saveExpense(expense: Expense): Expense {
  if (typeof window === "undefined") return expense;
  initLocalDb();
  const all = listExpenses();
  const idx = all.findIndex((e) => e.id === expense.id);
  if (idx < 0) {
    all.unshift(expense);
  } else {
    all[idx] = expense;
  }
  safeSetItem(STORAGE_KEYS.EXPENSES, JSON.stringify(all));
  return expense;
}

export function deleteExpense(id: string): void {
  if (typeof window === "undefined") return;
  initLocalDb();
  const all = listExpenses().filter((e) => e.id !== id);
  safeSetItem(STORAGE_KEYS.EXPENSES, JSON.stringify(all));
}

export function copyExpensesFromOrder(targetOrderId: string, sourceOrderId: string): void {
  const sourceExpenses = listExpenses(sourceOrderId);
  const now = new Date().toISOString();
  const today = now.slice(0, 10);
  for (const src of sourceExpenses) {
    saveExpense({
      id: "exp-" + Math.random().toString(36).slice(2, 9),
      orderId: targetOrderId,
      category: src.category,
      description: src.description,
      amount: src.amount,
      quantity: src.quantity,
      spentOn: today,
      createdAt: now,
    });
  }
}

// ── Expense Categories ────────────────────────────────────────
export function listExpenseCategories(): ExpenseCategory[] {
  if (typeof window === "undefined") return DEFAULT_EXPENSE_CATEGORIES;
  initLocalDb();
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
    return raw ? JSON.parse(raw) : DEFAULT_EXPENSE_CATEGORIES;
  } catch {
    return DEFAULT_EXPENSE_CATEGORIES;
  }
}

export function saveExpenseCategories(categories: ExpenseCategory[]): void {
  if (typeof window === "undefined") return;
  safeSetItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
}

// ── References API ─────────────────────────────────────────────
export function listReferences(): DesignReference[] {
  if (typeof window === "undefined") return SAMPLE_REFERENCES;
  initLocalDb();
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.REFERENCES);
    return raw ? JSON.parse(raw) : SAMPLE_REFERENCES;
  } catch {
    return SAMPLE_REFERENCES;
  }
}

export function saveReference(ref: DesignReference): DesignReference {
  if (typeof window === "undefined") return ref;
  initLocalDb();
  const all = listReferences();
  const idx = all.findIndex((r) => r.id === ref.id || r.slug === ref.slug);
  const updated = { ...ref, updatedAt: new Date().toISOString() };
  if (idx < 0) {
    all.push(updated);
  } else {
    all[idx] = updated;
  }
  safeSetItem(STORAGE_KEYS.REFERENCES, JSON.stringify(all));
  return updated;
}

export function deleteReference(id: string): void {
  if (typeof window === "undefined") return;
  initLocalDb();
  const all = listReferences().filter((r) => r.id !== id && r.slug !== id);
  safeSetItem(STORAGE_KEYS.REFERENCES, JSON.stringify(all));
}

export function resetReferences(): void {
  if (typeof window === "undefined") return;
  safeSetItem(STORAGE_KEYS.REFERENCES, JSON.stringify(SAMPLE_REFERENCES));
}

// Auto-add default expense lines for a new order
function autoAddDefaultExpensesForOrder(order: Order): void {
  try {
    const references = listReferences();
    const now = new Date().toISOString();
    const today = now.slice(0, 10);

    for (const item of order.items) {
      if (item.kind === "reference") {
        const ref = references.find((r) => r.id === item.referenceId || r.slug === item.slug);
        if (ref?.defaultCost) {
          for (const cost of ref.defaultCost) {
            saveExpense({
              id: "exp-" + Math.random().toString(36).slice(2, 9),
              orderId: order.id,
              category: cost.category,
              description: `${cost.description} (${item.name})`,
              amount: cost.amount,
              quantity: cost.quantity * (item.quantity || 1),
              spentOn: today,
              createdAt: now,
            });
          }
        }
      }
    }
  } catch {
    // Non-critical, fail silently if expense auto-adding encounters an issue
  }
}

// ── Export / Import / Reset / Clear ────────────────────────────
export function exportAllData(): string {
  const data = {
    version: DB_VERSION,
    exportedAt: new Date().toISOString(),
    orders: listOrders(),
    expenses: listExpenses(),
    references: listReferences(),
    categories: listExpenseCategories(),
  };
  return JSON.stringify(data, null, 2);
}

export function importAllData(jsonStr: string): { success: boolean; error?: string } {
  try {
    const parsed = JSON.parse(jsonStr);
    if (!parsed || typeof parsed !== "object") throw new Error("Invalid JSON structure");

    if (Array.isArray(parsed.orders)) {
      safeSetItem(STORAGE_KEYS.ORDERS, JSON.stringify(parsed.orders));
    }
    if (Array.isArray(parsed.expenses)) {
      safeSetItem(STORAGE_KEYS.EXPENSES, JSON.stringify(parsed.expenses));
    }
    if (Array.isArray(parsed.references)) {
      safeSetItem(STORAGE_KEYS.REFERENCES, JSON.stringify(parsed.references));
    }
    if (Array.isArray(parsed.categories)) {
      safeSetItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(parsed.categories));
    }
    safeSetItem(STORAGE_KEYS.VERSION, (parsed.version || DB_VERSION).toString());
    return { success: true };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Failed to import data" };
  }
}

export function resetToSampleData(): void {
  if (typeof window === "undefined") return;
  safeSetItem(STORAGE_KEYS.ORDERS, JSON.stringify(SAMPLE_ORDERS));
  safeSetItem(STORAGE_KEYS.EXPENSES, JSON.stringify(SAMPLE_EXPENSES));
  safeSetItem(STORAGE_KEYS.REFERENCES, JSON.stringify(SAMPLE_REFERENCES));
  safeSetItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(DEFAULT_EXPENSE_CATEGORIES));
  safeSetItem(STORAGE_KEYS.VERSION, DB_VERSION.toString());
}

export function clearAllData(): void {
  if (typeof window === "undefined") return;
  safeSetItem(STORAGE_KEYS.ORDERS, JSON.stringify([]));
  safeSetItem(STORAGE_KEYS.EXPENSES, JSON.stringify([]));
  safeSetItem(STORAGE_KEYS.REFERENCES, JSON.stringify([]));
  safeSetItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(DEFAULT_EXPENSE_CATEGORIES));
}
