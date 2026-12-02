// Design References and Expense types

import type { Occasion } from "./index";

export type CustomFieldType = "text" | "photo" | "select";

export interface CustomisableField {
  id: string;
  name: string;
  type: CustomFieldType;
  options?: string[]; // for select
  required: boolean;
  placeholder?: string;
}

export interface DefaultCostLine {
  id: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  quantity: number;
}

export interface DesignReference {
  id: string;
  title: string;
  slug: string;
  category: string;
  images: string[];
  imageAlt?: string;
  description: string;
  price: number | null; // null = "Price on request"
  priceIsStarting: boolean; // e.g. "From ₹X"
  occasionTags: Occasion[];
  customisableFields: CustomisableField[];
  leadDays: number;
  isActive: boolean;
  isFeatured: boolean;
  isPastOrder: boolean; // "Made for customers"
  sortOrder: number;
  defaultCost?: DefaultCostLine[];
  createdAt?: string;
  updatedAt?: string;
}

export type ExpenseCategory =
  | "Flowers"
  | "Frame"
  | "Printing"
  | "Packaging"
  | "Ribbon"
  | "Chocolates"
  | "Delivery"
  | "Ads"
  | "Other";

export interface Expense {
  id: string;
  orderId: string | null; // null = general expense
  category: ExpenseCategory;
  description: string;
  amount: number;
  quantity: number;
  spentOn: string; // ISO date YYYY-MM-DD
  receiptPhoto?: string; // base64 / data URL (max ~200 KB)
  createdAt: string;
}

export type OrderSource = "Website" | "Instagram" | "WhatsApp" | "Walk-in" | "Other";
export type PaymentMethod = "Cash" | "UPI" | "Razorpay" | "WhatsApp";
