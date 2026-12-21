import {
  BadgeCheck,
  Clock,
  Github,
  Globe,
  Linkedin,
  MapPin,
  Mic,
  Users,
  Wrench,
  Youtube,
  type LucideIcon,
} from "lucide-react";

import { PROFILE, SOCIALS } from "../../lib/profile";

/**
 * Who he is, at a glance: portrait, name, one-line bio, the three hats,
 * the city, and the doors outward. No chrome louder than the person.
 */

const ROLE_ICONS: Record<string, LucideIcon> = {
  Engineer: Wrench,
  Community: Users,
  Podcaster: Mic,
};

const SOCIAL_ICONS: Record<string, LucideIcon> = {
  github: Github,
  linkedin: Linkedin,
  youtube: Youtube,
  site: Globe,
};

export default function ProfileHero() {
  return (
    <header className="rise-in flex flex-col gap-5 sm:flex-row sm:gap-7">
      {/* TODO: swap the monogram for a portrait (next/image, /portrait.jpg)
          once a photo lands in public/. Keep the rounded-2xl frame. */}
      <div
        aria-hidden
        className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border border-line bg-raised sm:h-28 sm:w-28"
      >
        <span className="text-2xl font-semibold tracking-tight text-ink-2">
          GK
        </span>
      </div>

      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <h1 className="text-[26px] font-semibold leading-tight tracking-tight text-ink sm:text-3xl">
            {PROFILE.name}
          </h1>
          <BadgeCheck
            role="img"
            aria-label="Verified"
            className="h-5 w-5 shrink-0 text-[#4d9fd6]"
            fill="currentColor"
            stroke="var(--background)"
            strokeWidth={2.5}
          />
        </div>

        <p className="mt-2 max-w-[46ch] text-[15px] leading-relaxed text-ink-2">
          {PROFILE.bio}
        </p>

        <ul className="mt-4 flex flex-wrap gap-2">
          {PROFILE.roles.map((role) => {
            const Icon = ROLE_ICONS[role];
            return (
              <li
                key={role}
                className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-[13px] text-ink-2"
              >
                {Icon ? (
                  <Icon aria-hidden className="h-3.5 w-3.5 text-ink-3" />
                ) : null}
                {role}
              </li>
            );
          })}
        </ul>

        <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-ink-3">
          <span className="inline-flex items-center gap-1.5">
            <MapPin aria-hidden className="h-3.5 w-3.5" />
            {PROFILE.location}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock aria-hidden className="h-3.5 w-3.5" />
            {PROFILE.timezone}
          </span>
        </p>

        <ul className="mt-5 flex flex-wrap gap-2.5">
          {SOCIALS.map((social) => {
            const Icon = SOCIAL_ICONS[social.id];
            if (!Icon) return null;
            return (
              <li key={social.id}>
                <a
                  href={social.href}
                  target="_blank"
                  rel="noreferrer noopener"
                  aria-label={social.label}
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface text-ink-2 transition-colors duration-fast hover:border-line-strong hover:text-ink"
                >
                  <Icon aria-hidden className="h-[18px] w-[18px]" strokeWidth={1.75} />
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </header>
  );
}
