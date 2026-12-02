import { cn, formatINR } from "@/lib/utils";

interface PriceProps {
  value: number;
  from?: boolean;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
  fromClassName?: string;
  compareAt?: number | null;
}

export function Price({
  value,
  from = false,
  size = "md",
  className,
  fromClassName,
  compareAt,
}: PriceProps) {
  const sizeClasses = {
    xs: "text-[14px]",
    sm: "text-[15px]",
    md: "text-[17px] sm:text-[18px]",
    lg: "text-[22px] sm:text-[24px]",
    xl: "text-[28px] sm:text-[32px]",
  };

  const formatted = formatINR(value);

  return (
    <span className={cn("inline-flex items-baseline gap-1.5 font-sans", className)}>
      {from && (
        <span className={cn("text-[14px] font-normal text-text-muted", fromClassName)}>
          From
        </span>
      )}
      <span
        className={cn(
          "font-semibold text-text [font-variant-numeric:lining-nums_tabular-nums]",
          sizeClasses[size]
        )}
      >
        {formatted}
      </span>
      {compareAt && compareAt > value && (
        <span className="text-[14px] font-normal text-text-muted line-through [font-variant-numeric:lining-nums_tabular-nums]">
          <span className="sr-only">Original price </span>
          {formatINR(compareAt)}
        </span>
      )}
    </span>
  );
}
