import type { Metadata } from "next";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { AuthHashHandler } from "@/components/auth/AuthHashHandler";
import { NavProgress } from "@/components/NavProgress";
import { AvatarHoverLayer } from "@/components/AvatarHoverLayer";
import { Suspense } from "react";
import { MetaPixelBootstrap } from "@/components/MetaPixelBootstrap";
import { Analytics } from "@vercel/analytics/next";
import { MetaPixel } from "@/components/MetaPixel";
import { ChromeGate } from "@/components/ChromeGate";

const faviconUrl =
  "https://lzeljgbudkqpbmbbbsex.supabase.co/storage/v1/object/public/site-assets/logos/MWPG_Logo_FAVICON.png";

export const metadata: Metadata = {
  title: "Milky Way Photographers Guild",
  description: "A private image-first guild for Milky Way photographers.",
  icons: {
    icon: faviconUrl,
    shortcut: faviconUrl,
    apple: faviconUrl,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Mulish:wght@400;500;600;700;800&family=Oswald:wght@400;500;600;700&display=swap" rel="stylesheet" />
        <MetaPixelBootstrap />
      </head>
      <body>
        <ChromeGate><MetaPixel /></ChromeGate>
        <ChromeGate><Suspense fallback={null}><NavProgress /></Suspense></ChromeGate>
        <AuthHashHandler />
        <ChromeGate><Header /></ChromeGate>
        <main>{children}</main>
        <ChromeGate><Footer /></ChromeGate>
        <ChromeGate><AvatarHoverLayer /></ChromeGate>
        <Analytics />
      </body>
    </html>
  );
}
