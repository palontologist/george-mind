import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk } from "next/font/google";
import "./globals.css";

const hanken = Hanken_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-hanken",
  display: "swap",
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
    <html lang="en" className={`dark ${hanken.variable}`} suppressHydrationWarning>
      <body className="bg-ground text-ink antialiased">{children}</body>
    </html>
  );
}
