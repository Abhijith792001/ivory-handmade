"use client";

import { Instagram, Quote } from "lucide-react";
import { SectionHeading } from "@/components/brand/section-heading";
import { SmartImage } from "@/components/ui/smart-image";
import { loveNotes, siteConfig } from "@/lib/config";
import { FadeUp, Stagger, StaggerItem } from "@/components/brand/motion";

export function LoveNotes() {
  // Only display non-draft entries in production/public display
  const activeNotes = loveNotes.filter((n) => !n.draft);

  return (
    <section className="bg-ivory border-y border-border py-16 sm:py-24">
      <div className="container">
        <SectionHeading
          eyebrow="From our customers"
          title="Love"
          script="Notes"
          description="Heartfelt messages from the people who've shared our handmade creations."
        />

        <Stagger className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 max-w-5xl mx-auto">
          {activeNotes.map((note) => (
            <StaggerItem key={note.id}>
              <div className="group relative flex h-full flex-col justify-between rounded-3xl bg-surface border border-border p-6 sm:p-7 shadow-card transition duration-300 hover:-translate-y-1 hover:border-sage hover:shadow-lift">
                <div>
                  <div className="flex items-center justify-between text-sage">
                    <Quote className="h-8 w-8 opacity-70" />
                    {note.instagramUrl && (
                      <a
                        href={note.instagramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-full bg-ivory p-2 text-text-muted hover:text-sage transition border border-border"
                        aria-label={`View ${note.customerName}'s post on Instagram`}
                        title="View on Instagram"
                      >
                        <Instagram className="h-4 w-4" />
                      </a>
                    )}
                  </div>

                  {/* Customer photo / screenshot if available */}
                  {note.image && (
                    <div className="mt-4 relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-border bg-ivory">
                      <SmartImage
                        src={note.image}
                        alt={note.imageAlt || `Photo shared by ${note.customerName}`}
                        fill
                        sizes="(max-width: 640px) 100vw, 33vw"
                        className="object-cover group-hover:scale-105 transition duration-500"
                      />
                    </div>
                  )}

                  {/* Short Quote */}
                  <p className="mt-4 font-serif text-lg sm:text-xl text-text leading-relaxed">
                    “{note.quote}”
                  </p>
                </div>

                {/* Customer name & city */}
                <div className="mt-6 flex items-center justify-between border-t border-border/70 pt-4">
                  <div>
                    <p className="font-sans font-semibold text-sm text-text">
                      {note.customerName}
                    </p>
                    <p className="text-xs text-text-muted">
                      {note.city}
                    </p>
                  </div>

                  {note.instagramUrl && (
                    <a
                      href={note.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-medium text-sage hover:underline"
                    >
                      Instagram post →
                    </a>
                  )}
                </div>
              </div>
            </StaggerItem>
          ))}
        </Stagger>

        {/* Footer Link to Instagram */}
        <FadeUp className="mt-12 text-center">
          <a
            href={siteConfig.instagram}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-sm font-medium text-text-muted hover:text-sage transition underline underline-offset-4"
          >
            <Instagram className="h-4 w-4 text-sage" />
            <span>See more on Instagram @our_ivory</span>
          </a>
        </FadeUp>
      </div>
    </section>
  );
}
