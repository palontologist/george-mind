import type { Metadata, Viewport } from "next";
import {
  Cormorant_Upright,
  Geist,
  Geist_Mono,
  Mansalva,
} from "next/font/google";
import "./globals.css";

/**
 * Brand type system — see src/lib/brand.ts for the role mapping.
 * Geist carries body/UI, Geist Mono is diegetic (metrics/readouts),
 * Cormorant Upright is the editorial display voice, Mansalva is a
 * sparing handwritten accent.
 */
const geist = Geist({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-geist-sans",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-geist-mono",
  display: "swap",
});

// Cormorant Upright ships a single (upright) style; `italic` in the UI is
// synthesized by the browser, which keeps the existing "thought" quotes intact.
const cormorant = Cormorant_Upright({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-cormorant",
  display: "swap",
});

// Optional accent — never preloaded, only fetched when a page uses it.
const mansalva = Mansalva({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-mansalva",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: "George Karani — Engineer, Community Builder & Podcaster",
  description:
    "Engineer, community builder & podcaster. On a mission to advance embodied AI and custom silicon. Nairobi, Kenya.",
};

export const viewport: Viewport = {
  themeColor: "#100e0c",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`dark ${geist.variable} ${geistMono.variable} ${cormorant.variable} ${mansalva.variable}`}
      suppressHydrationWarning
    >
      <body className="bg-ground text-ink antialiased">{children}</body>
    </html>
  );
}
