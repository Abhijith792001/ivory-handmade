import { cn } from "@/lib/utils";
import { HeartDivider } from "./botanical";
import { FadeUp } from "./motion";

export function SectionHeading({
  eyebrow,
  title,
  script,
  description,
  className,
  align = "center",
}: {
  eyebrow?: string;
  title: string;
  script?: string;
  description?: string;
  className?: string;
  align?: "center" | "left";
}) {
  return (
    <FadeUp className={cn("mb-10 sm:mb-14", align === "center" ? "text-center" : "text-left", className)}>
      {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
      <h2 className="heading-lg text-balance text-text">
        {title} {script && <span className="font-script text-[1.25em] font-normal text-sage">{script}</span>}
      </h2>
      <HeartDivider className={cn("mt-3", align === "left" && "justify-start")} />
      {description && <p className={cn("mt-4 max-w-xl text-[16px] leading-[1.6] text-text-muted", align === "center" && "mx-auto")}>{description}</p>}
    </FadeUp>
  );
}
