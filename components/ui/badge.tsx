import { cn } from "@/lib/utils";

export function Badge({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full bg-ivory border border-border px-3 py-1 font-sans text-[12px] font-medium tracking-[0.08em] text-text shadow-xs",
        className
      )}
      {...props}
    />
  );
}
