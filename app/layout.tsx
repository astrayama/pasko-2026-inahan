import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

const script = localFont({
  src: "./fonts/great-vibes.woff2",
  weight: "400",
  display: "block",
  variable: "--font-script",
});

const text = localFont({
  src: [
    { path: "./fonts/fraunces-normal.woff2", weight: "100 900", style: "normal" },
    { path: "./fonts/fraunces-italic.woff2", weight: "100 900", style: "italic" },
  ],
  display: "swap",
  variable: "--font-text",
});

const site = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

const title = "Maayong Pasko";
const description = "A little Christmas greeting, with love.";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title,
  description,
  // A personal greeting, so keep it out of search results.
  robots: { index: false, follow: false },
  openGraph: {
    title,
    description,
    type: "website",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Merry Christmas" }],
  },
  twitter: { card: "summary_large_image", title, description, images: ["/og.jpg"] },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0b1a2c",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${script.variable} ${text.variable}`}>
      <body>{children}</body>
    </html>
  );
}
