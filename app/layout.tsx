import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import Footer from "@/components/Footer";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const grotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-grotesk",
});

const envUrl = process.env.NEXT_PUBLIC_SITE_URL;
const siteUrl = new URL(
  envUrl && !envUrl.includes("localhost") ? envUrl : "https://teyrano.com"
);

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default:
      "Teyrano — Compare Properties All-In: Title Audit, Costs & Cash Outflow",
    template: "%s | Teyrano",
  },
  description:
    "Teyrano's Comparison Desk audits title, RERA, liens and tax clearance (ProofBar 7-point check) and shows the true all-in cost and cash outflow till possession for India & Dubai property — side by side.",
  keywords: [
    "compare property India Dubai",
    "all-in property cost calculator",
    "NRI property title verification",
    "RERA title audit",
    "property comparison desk",
    "stamp duty registration cost comparison",
    "buy property India from abroad",
  ],
  alternates: {
    canonical: "/",
    types: { "application/rss+xml": "/rss.xml" },
  },
  openGraph: {
    type: "website",
    siteName: "Teyrano",
    url: "/",
    title: "Teyrano — Compare Properties All-In: Title Audit, Costs & Cash Outflow",
    description:
      "The only desk that puts a 7-point title & RERA audit next to the true all-in cost of every property — built for NRI and cross-border buyers.",
    images: [{ url: new URL("/api/og", siteUrl).toString(), width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Teyrano — Compare Properties All-In",
    description:
      "7-point title audit + true all-in cost, side by side. Built for NRI & cross-border buyers.",
    images: [new URL("/api/og", siteUrl).toString()],
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${grotesk.variable}`}
      suppressHydrationWarning
    >
      <body suppressHydrationWarning>
        {children}
        <Footer />
      </body>
    </html>
  );
}
