import Image from "next/image";
import { Award } from "lucide-react";

import { AWARDS } from "../../lib/profile";

/**
 * On the wall: the CMX Connect Awards '26 certificates for the Nairobi
 * chapter, hung in warm frames like the recognition wall on the inspo.
 * Each frame opens the full certificate.
 */
export default function AwardsWall() {
  return (
    <section className="rise-in mt-12" style={{ animationDelay: "120ms" }}>
      <h2 className="label-quiet flex items-center gap-2">
        <Award aria-hidden className="h-3.5 w-3.5" />
        On the wall
      </h2>

      <div className="mt-4 grid gap-5 sm:grid-cols-2">
        {AWARDS.map((award) => (
          <a
            key={award.title}
            href={award.img}
            target="_blank"
            rel="noreferrer noopener"
            className="group block"
          >
            <figure
              className="rounded-lg border border-line-strong bg-raised p-2 transition-colors duration-fast group-hover:border-line-strong"
              style={{
                boxShadow:
                  "0 1px 2px rgba(10,9,8,0.5), 0 14px 34px rgba(10,9,8,0.45)",
              }}
            >
              <div className="relative aspect-[16/9] overflow-hidden rounded-sm bg-ground-deep">
                <Image
                  src={award.img}
                  alt={`${award.title} — CMX Connect Awards 2026, Nairobi Chapter led by George Karani`}
                  fill
                  sizes="(min-width: 640px) 320px, 100vw"
                  className="object-cover"
                />
              </div>
            </figure>
            <figcaption className="mt-3">
              <p className="text-sm font-medium text-ink">{award.title}</p>
              <p className="mt-1 text-[13px] leading-snug text-ink-3">
                {award.note}
              </p>
              <p className="label-quiet mt-1.5 text-ink-muted">{award.issuer}</p>
            </figcaption>
          </a>
        ))}
      </div>
    </section>
  );
}
