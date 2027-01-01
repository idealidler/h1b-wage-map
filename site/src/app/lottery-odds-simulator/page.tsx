import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Calculator, MapPin, Scale } from "lucide-react";
import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";
import Breadcrumbs from "@/components/Breadcrumbs";
import ShareLinkButton from "@/components/ShareLinkButton";
import FaqAccordion from "@/components/FaqAccordion";
import LotteryOddsSimulator from "@/components/LotteryOddsSimulator";
import { LOTTERY_SIMULATOR_FAQ, LOTTERY_SIMULATOR_PATH } from "@/lib/lotterySimulator";
import { buildPageMetadata, SITE_URL } from "@/lib/seoMetadata";
import { buildBreadcrumbJsonLd } from "@/lib/seoSchemas";
import { WAGE_RULE_2027_PAGE_PATH } from "@/lib/wageRule2027";

export const metadata: Metadata = buildPageMetadata({
  title: "H-1B Weighted Lottery Odds Simulator",
  description:
    "Simulate H-1B Level 1–4 weighted lottery odds, Master's cap, Feb 2027 pool compression & 3-year OPT chances. Compare NIW, O-1 & cap-exempt fallbacks.",
  path: LOTTERY_SIMULATOR_PATH,
});

export default function LotteryOddsSimulatorPage() {
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: LOTTERY_SIMULATOR_FAQ.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  const softwareAppJsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "H-1B Weighted Lottery Odds & Fallback Pathway Simulator",
    url: `${SITE_URL}${LOTTERY_SIMULATOR_PATH}`,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    description:
      "Interactive simulator modeling DHS H-1B weighted selection probabilities (Levels I–IV), U.S. Master's cap, Feb 9, 2027 pool-compression scenarios, multi-year OPT odds, and non-lottery visa alternatives.",
    author: {
      "@type": "Person",
      name: "Akshay Jain",
      url: "https://www.linkedin.com/in/akshayjain128/",
    },
  };

  return (
    <main id="main-content" tabIndex={-1} className="dashboard-canvas min-h-dvh flex flex-col font-sans">
      <Navbar />

      <div className="page-container py-6 sm:py-10 flex-grow flex flex-col gap-6 sm:gap-8">
        <header className="border-b border-border pb-6 space-y-3">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Lottery Odds Simulator" },
            ]}
          />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1.5 max-w-3xl">
              <div className="inline-flex items-center gap-1.5 type-caption font-semibold text-brand-primary">
                <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                FY 2027 &amp; FY 2028 Weighted Selection · Interactive Model
              </div>
              <h1 className="type-h1">
                H-1B Weighted Lottery Odds &amp; Fallback Simulator
              </h1>
              <p className="type-body text-text-muted">
                Test how wage levels (1×–4×), U.S. Master&apos;s Cap, remaining OPT attempts, and potential Feb 9, 2027 pool compression affect your selection odds—then compare realistic non-lottery backup pathways.
              </p>
            </div>
            <ShareLinkButton />
          </div>
        </header>

        <LotteryOddsSimulator />

        {/* Practical FAQs */}
        <section aria-labelledby="sim-faq-heading" className="space-y-4">
          <h2 id="sim-faq-heading" className="type-h2">
            Frequently Asked Questions
          </h2>
          <div className="card-container overflow-hidden">
            <FaqAccordion items={LOTTERY_SIMULATOR_FAQ} />
          </div>
        </section>

        {/* Cross-Navigation Footer Card */}
        <section
          aria-label="Next steps and related tools"
          className="card-info p-5 sm:p-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between"
        >
          <div className="space-y-1">
            <h2 className="type-h3">Not sure which wage level your salary clears?</h2>
            <p className="type-body-sm text-text-secondary">
              Verify your exact county threshold under active 2026–27 tables and modeled Feb 9, 2027 cutoffs.
            </p>
          </div>
          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:shrink-0">
            <Link href="/" prefetch={false} className="btn-primary whitespace-nowrap">
              <MapPin className="h-4 w-4" aria-hidden="true" />
              Open Wage Map
            </Link>
            <Link href={WAGE_RULE_2027_PAGE_PATH} prefetch={false} className="btn-secondary whitespace-nowrap">
              <Scale className="h-4 w-4" aria-hidden="true" />
              Feb 9, 2027 Rule
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            faqJsonLd,
            softwareAppJsonLd,
            buildBreadcrumbJsonLd([
              { name: "Home", path: "/" },
              { name: "Lottery Odds Simulator", path: LOTTERY_SIMULATOR_PATH },
            ]),
          ]),
        }}
      />

      <SiteFooter />
    </main>
  );
}
