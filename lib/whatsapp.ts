import { siteConfig } from "@/lib/config";
import { formatDate, formatINR } from "@/lib/utils";
import type { CartItem } from "@/types";

export function waLink(text: string, number = siteConfig.whatsappNumber) {
  // If arguments were passed as (number, text), normalize gracefully
  let finalNumber = number;
  let finalText = text;
  if (/^\+?\d{10,13}$/.test(text.trim()) && number && number.length > 15) {
    finalNumber = text;
    finalText = number;
  }
  const cleanNumber = finalNumber.replace(/\D/g, "");
  const target = cleanNumber.length === 10 ? `91${cleanNumber}` : cleanNumber;
  return `https://wa.me/${target || siteConfig.whatsappNumber}?text=${encodeURIComponent(finalText)}`;
}

const isRemote = (u?: string) => !!u && u.startsWith("http");

export function describeItem(i: CartItem) {
  if (i.kind === "product") {
    const opts = Object.entries(i.options).map(([k, v]) => `${k}: ${v}`).join(", ");
    const extra = [i.note ? `Note: "${i.note}"` : "", i.deliveryDate ? `Needed by ${formatDate(i.deliveryDate)}` : ""].filter(Boolean);
    return `${i.name}${opts ? ` (${opts})` : ""}${extra.length ? `\n   ${extra.join(" · ")}` : ""}`;
  }
  if (i.kind === "frame") {
    return (
      `Custom frame ${i.sizeLabel} ${i.orientation}, ${i.styleName}${i.mat ? " + white mat" : ""}` +
      `${i.engraving ? `, engraving "${i.engraving}"` : ""}` +
      `${isRemote(i.previewUrl) ? `\n   Preview: ${i.previewUrl}` : "\n   (I'll send the photo here)"}`
    );
  }
  if (i.kind === "gift") {
    return (
      `Build-your-own gift (${i.boxName} box): ${i.items.map((x) => x.name).join(", ")}; box ${i.boxColor}, ribbon ${i.ribbonColor}, filler ${i.fillerColor}` +
      `${i.note ? `\n   Card: "${i.note}"` : ""}${isRemote(i.previewUrl) ? `\n   Preview: ${i.previewUrl}` : ""}`
    );
  }
  const custom = i.customValues ? Object.entries(i.customValues).map(([k, v]) => `${k}: ${v}`).join(", ") : "";
  const extra = [custom, i.notes ? `Changes: "${i.notes}"` : "", i.deliveryDate ? `Needed by ${formatDate(i.deliveryDate)}` : ""].filter(Boolean);
  return `Design Reference · ${i.name}${extra.length ? `\n   ${extra.join(" · ")}` : ""}`;
}

export function orderWhatsAppMessage(o: {
  orderCode?: string;
  name: string;
  phone: string;
  address: string;
  deliveryDate: string;
  timeSlot: string;
  giftMessage?: string;
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
}) {
  const lines = [
    `Hello Ivory ♡ I'd like to place an order${o.orderCode ? ` (#${o.orderCode})` : ""}.`,
    "",
    ...o.items.map((i, n) => `${n + 1}. ${describeItem(i)}\n   × ${i.quantity} = ${formatINR(i.unitPrice * i.quantity)}`),
    "",
    `Subtotal: ${formatINR(o.subtotal)}`,
    `Delivery: ${o.deliveryFee ? formatINR(o.deliveryFee) : "Free"}`,
    `Total: ${formatINR(o.total)}`,
    "",
    `Name: ${o.name}`,
    `Phone: ${o.phone}`,
    `Address: ${o.address}`,
    `Delivery: ${formatDate(o.deliveryDate)}, ${o.timeSlot}`,
  ];
  if (o.giftMessage) lines.push(`Gift message: "${o.giftMessage}"`);
  return lines.join("\n");
}
