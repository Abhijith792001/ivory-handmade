import { HeartDivider, Sprig } from "@/components/brand/botanical";
import { FadeUp } from "@/components/brand/motion";

export function PageHeader({ eyebrow, title, script, description }: { eyebrow?: string; title: string; script?: string; description?: string }) {
  return (
    <section className="relative overflow-hidden supports-[overflow:clip]:overflow-clip border-b border-border bg-ivory">
      <Sprig className="pointer-events-none absolute -left-4 -top-6 h-48 w-28 -rotate-[30deg] opacity-30 text-border" />
      <Sprig className="pointer-events-none absolute -bottom-10 -right-2 h-48 w-28 rotate-[24deg] opacity-30 text-border" />
      <FadeUp className="container relative py-12 text-center sm:py-16">
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h1 className="heading-xl text-balance text-text">
          {title} {script && <span className="font-script text-[1.2em] font-normal text-sage">{script}</span>}
        </h1>
        <HeartDivider className="mt-4" />
        {description && <p className="mx-auto mt-4 max-w-xl text-[16px] leading-[1.6] text-text-muted">{description}</p>}
      </FadeUp>
    </section>
  );
}
