import type { Metadata } from "next";
import Script from "next/script";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Analytics } from "@vercel/analytics/react";
import WageRuleAnnouncementModal from "@/components/WageRuleAnnouncementModal";
import { normalizeCfWebAnalyticsToken, normalizeGaMeasurementId } from "@/lib/analytics";
import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL } from "@/lib/seoMetadata";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

// --- SEO CONFIGURATION ---
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "H-1B Wage Levels & Map: Checker + 2026–27 OFLC Data",
    template: "%s | WageMap",
  },

  description:
    "Check H-1B Level 1–4 prevailing wage ranges by county & SOC code. Compare active 2026–27 DOL OFLC thresholds vs. Est. Feb 2027 rules + employer LCA filings.",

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
    title: "H-1B Wage Levels & Map: Checker + 2026–27 OFLC Data",
    description:
      "Check H-1B Level 1–4 prevailing wage ranges by county & SOC code. Compare active 2026–27 DOL OFLC thresholds vs. Est. Feb 2027 rules + employer LCA filings.",
    url: SITE_URL,
    siteName: SITE_NAME,
    locale: "en_US",
    type: "website",
    images: [DEFAULT_OG_IMAGE],
  },

  twitter: {
    card: "summary_large_image",
    title: "H-1B Wage Levels & Map: Checker + 2026–27 OFLC Data",
    description:
      "Check H-1B Level 1–4 prevailing wage ranges by county & SOC code, Est. Feb 2027 thresholds & employer LCA filings.",
    images: [DEFAULT_OG_IMAGE.url],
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
    "@type": "WebSite",
    name: SITE_NAME,
    alternateName: ["H1B Wage Map", "H1B Wage Level Map", "WageMap H1B"],
    url: SITE_URL,
  };

  const gaMeasurementId = normalizeGaMeasurementId(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID);
  const cfWebAnalyticsToken = normalizeCfWebAnalyticsToken(process.env.NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN);
  const enableVercelAnalytics = process.env.NEXT_OUTPUT !== "export" && !cfWebAnalyticsToken;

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
        {gaMeasurementId ? (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${gaMeasurementId}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
window.gtag = gtag;
gtag('js', new Date());
gtag('config', '${gaMeasurementId}', { send_page_view: true });`}
            </Script>
          </>
        ) : null}
        {cfWebAnalyticsToken ? (
          <Script
            src="https://static.cloudflareinsights.com/beacon.min.js"
            strategy="afterInteractive"
            data-cf-beacon={JSON.stringify({ token: cfWebAnalyticsToken, spa: false })}
          />
        ) : null}
        {enableVercelAnalytics ? <Analytics /> : null}
      </body>
    </html>
  );
}