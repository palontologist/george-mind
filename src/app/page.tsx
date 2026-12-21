import Link from "next/link";

import Contact from "../components/Contact";
import AskMeAbout from "../components/profile/AskMeAbout";
import AwardsWall from "../components/profile/AwardsWall";
import HighlightPodcast from "../components/profile/HighlightPodcast";
import LatestWriting from "../components/profile/LatestWriting";
import ProfileHero from "../components/profile/ProfileHero";
import ProjectFlow from "../components/profile/ProjectFlow";

/**
 * The front door.
 *
 * A quiet profile card that still tells the whole story: who George is,
 * what he last published, how a thought becomes proof in the physical
 * world, the recognition on the wall, and the doors to reach him. The
 * immersive mind atlas lives one click away at /mind.
 */
export default function Home() {
  return (
    <main className="min-h-svh bg-ground text-ink">
      <div className="mx-auto w-full max-w-[680px] px-5 pb-14 pt-14 sm:pt-20">
        <ProfileHero />

        <div className="mt-10 grid gap-4 md:grid-cols-2">
          <HighlightPodcast />
          <LatestWriting />
        </div>

        <ProjectFlow />

        <AwardsWall />

        <AskMeAbout />

        <footer
          className="rise-in mt-12 border-t border-line pt-5"
          style={{ animationDelay: "240ms" }}
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="label-quiet">Get in touch</span>
            <Contact variant="inline" />
          </div>
          <div className="mt-4 flex items-center justify-between gap-4 border-t border-line pt-4">
            <span className="text-[12px] text-ink-muted">
              © 2026 George Karani
            </span>
            <Link
              href="/mind"
              className="label-quiet transition-colors duration-fast hover:text-ink"
            >
              Enter the mind atlas →
            </Link>
          </div>
        </footer>
      </div>
    </main>
  );
}
