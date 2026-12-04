import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Space_Grotesk } from "next/font/google";
import type { ReactNode } from "react";
import { getSiteUrl } from "@/lib/site-url";
import { DEFAULT_WRAPPED_YEAR } from "@/types/wrapped";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono-face",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: getSiteUrl(),
  title: {
    default: `GitHub Wrapped ${DEFAULT_WRAPPED_YEAR} — Your Year in Code`,
    template: "%s | GitHub Wrapped",
  },
  description:
    "Turn any public GitHub profile into an animated, Spotify Wrapped-style story of commits, top languages, coding clock, and AI-roasted developer archetypes.",
  openGraph: {
    title: `GitHub Wrapped ${DEFAULT_WRAPPED_YEAR} — Your Year in Code`,
    description:
      "Unwrap your year on GitHub with animated stats, 24-hour coding clock, and a roast-worthy developer archetype.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `GitHub Wrapped ${DEFAULT_WRAPPED_YEAR} — Your Year in Code`,
    description:
      "Unwrap your year on GitHub with animated stats, 24-hour coding clock, and a roast-worthy developer archetype.",
  },
};

export const viewport: Viewport = {
  themeColor: "#07070c",
  colorScheme: "dark",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${jetbrainsMono.variable} dark`}
    >
      <body className="min-h-dvh bg-[#07070c] font-sans text-[#f6f6fa] antialiased selection:bg-[#b8ff3b] selection:text-[#07070c]">
        {children}
      </body>
    </html>
  );
}
