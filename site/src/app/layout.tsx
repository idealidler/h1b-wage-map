import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import WageRuleAnnouncementModal from "@/components/WageRuleAnnouncementModal";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

// --- SEO CONFIGURATION ---
export const metadata: Metadata = {
  metadataBase: new URL("https://www.wagelevelh1b.com"),
  title: {
    default: "H-1B Wage Level Checker & OFLC Wage Map (2026–2027)",
    template: "%s | H-1B Wage Map",
  },

  description:
    "Check US H-1B prevailing wage levels (Level 1–4), DOL OFLC salary thresholds by county and SOC code, and employer LCA wage filings for 2026–2027.",

  alternates: {
    canonical: "/",
  },

  keywords: [
    "H1B wage level",
    "H1B wage level calculator",
    "OFLC wage search",
    "DOL wage levels",
    "H1B wage map",
    "H1B wage level map",
    "LCA wages",
    "H-1B prevailing wage",
    "SOC code lookup",
    "OFLC wage data 2026 2027",
    "county prevailing wage",
  ],

  openGraph: {
    title: "H-1B Wage Level Checker & OFLC Wage Map (2026–2027)",
    description:
      "Check H-1B Level 1–4 prevailing wage thresholds across US counties, look up SOC codes, and search historical employer LCA filings for 2026–2027.",
    url: "https://www.wagelevelh1b.com",
    siteName: "H1B Wage Map",
    locale: "en_US",
    type: "website",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "H-1B Wage Level Checker and County Map Preview",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "H-1B Wage Level Checker & OFLC Wage Map (2026–2027)",
    description:
      "Check H-1B Level 1–4 prevailing wages across US counties, look up SOC codes, and search employer LCA filings.",
    images: ["/og-image.png"],
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: "H1B Wage Map",
        alternateName: ["H1B Wage Level Map", "WageMap H1B"],
        url: "https://www.wagelevelh1b.com",
        potentialAction: {
          "@type": "SearchAction",
          target: "https://www.wagelevelh1b.com/?soc={search_term_string}",
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "SoftwareApplication",
        name: "H-1B Wage Level Checker & OFLC Wage Map (2026–2027)",
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
        description:
          "Check US H-1B Level 1–4 prevailing wage thresholds across counties using official Department of Labor OFLC data (July 2026 – June 2027) and employer LCA filings.",
        author: {
          "@type": "Person",
          name: "Akshay Jain",
          url: "https://www.linkedin.com/in/akshayjain128/",
        },
      },
    ],
  };

  return (
    <html lang="en">
      <body className={`${geist.variable} ${geistMono.variable}`}>
        <a className="skip-link" href="#main-content">
          Skip to main content
        </a>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        
        {children}
        <WageRuleAnnouncementModal />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}