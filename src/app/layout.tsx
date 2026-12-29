import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";

import { World } from "@/components/live/World";
import { Counter } from "@/components/site/Counter";
import { Header } from "@/components/site/Header";
import { JsonLd } from "@/components/site/JsonLd";
import { LoadingLogo } from "@/components/site/LoadingLogo";
import { Menu } from "@/components/site/Menu";
import { SkipLink } from "@/components/site/SkipLink";
import { PERSON, SITE_URL } from "@/content/site";
import { PREVIEW } from "@/lib/preview";
import { siteData } from "@/lib/structured";
import { VIEW_SCRIPT } from "@/lib/view";
import "./globals.css";

const grotesk = localFont({
  src: [
    { path: "../fonts/space-grotesk-latin-500-normal.woff2", weight: "500" },
    { path: "../fonts/space-grotesk-latin-700-normal.woff2", weight: "700" },
  ],
  variable: "--font-grotesk",
  display: "swap",
});
const instrument = localFont({
  src: [
    { path: "../fonts/instrument-sans-latin-400-normal.woff2", weight: "400" },
    { path: "../fonts/instrument-sans-latin-600-normal.woff2", weight: "600" },
  ],
  variable: "--font-instrument",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: PERSON.name,
  authors: [{ name: PERSON.name, url: SITE_URL }],
  creator: PERSON.name,
  formatDetection: { telephone: false, address: false, email: false },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#0b0a09", colorScheme: "dark" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The script in the head sets the view on this element before React arrives, so the two can differ here and only here.
    <html lang="en" className={`${grotesk.variable} ${instrument.variable}`} data-single={PREVIEW ? "yes" : undefined} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: VIEW_SCRIPT }} />
        <JsonLd data={siteData} />
      </head>
      <body>
        <Counter />
        <SkipLink />
        <Header />
        <Menu />
        <LoadingLogo />
        <main id="content" tabIndex={-1}>
          <World grotesk={grotesk.style.fontFamily} />
          <div className="words">{children}</div>
        </main>
      </body>
    </html>
  );
}
