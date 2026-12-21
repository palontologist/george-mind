import DeskHero from "../components/desk/DeskHero";
import ProfileSections from "../components/profile/ProfileSections";

/**
 * The front door.
 *
 * The desk is the hero on capable desktops: projects on the laptop, the face
 * reacting to whatever is browsed. Smaller screens get a quiet still of the
 * same desk. Either way the flat profile sits below as the readable story —
 * who George is, what he last published, how a thought becomes proof, the
 * recognition on the wall, and the doors to reach him.
 */
export default function Home() {
  return (
    <main className="min-h-svh bg-ground text-ink">
      <DeskHero />
      <ProfileSections />
    </main>
  );
}
