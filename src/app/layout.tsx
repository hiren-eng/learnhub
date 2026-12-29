import type { Metadata } from "next";
import { Archivo_Black, Inter, Literata, IBM_Plex_Mono } from "next/font/google";
import { BRAND, HERO } from "@/lib/site-content";
import "./globals.css";

// Three type roles (see globals.css): serif carries content, sans carries the
// interface, mono carries data and eyebrow labels. A fourth, brand-layer face —
// Archivo Black as --font-display — sets public-page headlines only.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const literata = Literata({
  subsets: ["latin"],
  variable: "--font-literata",
  display: "swap",
  axes: ["opsz"],
});
const archivoBlack = Archivo_Black({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-archivo-black",
  display: "swap",
});
const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-mono",
  display: "swap",
});

// Workshop landing pages point at relative OG images, and a share preview only
// resolves if Next knows the site's origin. Without metadataBase every card
// would reference localhost — set NEXT_PUBLIC_SITE_URL (or NEXTAUTH_URL) in
// production.
const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? process.env.NEXTAUTH_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${BRAND.name} — ${HERO.headline}`, template: `%s` },
  description: HERO.subline,
};

// Applies the stored theme before first paint (no flash). Defaults to the OS
// preference; the nav ThemeToggle writes localStorage("theme").
const THEME_BOOTSTRAP = `try{var t=localStorage.getItem("theme");if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${literata.variable} ${plexMono.variable} ${archivoBlack.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
