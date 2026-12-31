import Link from "next/link";
import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";
import Breadcrumbs from "@/components/Breadcrumbs";
import FaqAccordion from "@/components/FaqAccordion";
import { FEDERAL_REGISTER_FAQ, FEDERAL_REGISTER_RULE_URL } from "@/lib/federalRegisterFaq";
import { buildBreadcrumbJsonLd } from "@/lib/seoSchemas";
import { ArrowRight, Scale, UserCheck, ShieldAlert, CalendarClock, ExternalLink, GitCompare } from "lucide-react";

const KEY_TAKEAWAYS = [
  {
    icon: Scale,
    title: "Weighted lottery entries",
    desc: "The random lottery is replaced with a wage-weighted system. Beneficiaries receive 1 to 4 entries based on their OEWS wage level (Level IV = 4×, Level I = 1×).",
    color: "text-brand-primary",
    bg: "bg-brand-primary-muted border border-brand-primary-border",
  },
  {
    icon: UserCheck,
    title: "Unique beneficiaries only",
    desc: "Each individual enters the lottery pool only once. Submitting multiple registrations across different employers does not increase selection odds.",
    color: "text-warning-text",
    bg: "bg-warning-bg border border-warning-border",
  },
  {
    icon: ShieldAlert,
    title: "Strict compliance",
    desc: "Registrations must represent a bona fide job offer. The final petition must match the registration details (SOC code, worksite location, and wage level).",
    color: "text-error-text",
    bg: "bg-error-bg border border-error-border",
  },
  {
    icon: CalendarClock,
    title: "FY 2027 timeline",
    desc: "The DHS weighted selection rule took effect February 27, 2026 for the FY 2027 cap season. USCIS announces exact registration dates at least 30 days in advance.",
    color: "text-success-text",
    bg: "bg-success-bg border border-success-border",
  },
];

export default function FaqPage() {
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FEDERAL_REGISTER_FAQ.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  return (
    <main id="main-content" tabIndex={-1} className="dashboard-canvas min-h-dvh flex flex-col font-sans">
      <Navbar />

      <div className="page-container-narrow py-8 sm:py-10 flex-grow flex flex-col gap-6">
        <header className="border-b border-border pb-6 space-y-3">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "FY 2027 & FY 2028 FAQ" }]} />
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <h1 className="type-h1">
                FY 2027 H-1B Rule FAQ
              </h1>
              <p className="mt-2 type-body text-text-muted">
                Plain-language answers on the weighted selection process, wage mapping, and compliance requirements based on the official DHS rule.
              </p>
            </div>
            <a
              href={FEDERAL_REGISTER_RULE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary btn-sm whitespace-nowrap self-start sm:self-auto"
            >
              Federal Register doc
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </header>

        <section aria-labelledby="two-rules-heading" className="card-container border-l-4 border-l-brand-primary p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2 type-h4">
            <GitCompare className="h-4 w-4 text-brand-primary" aria-hidden="true" />
            <h2 id="two-rules-heading">Two separate rules — don&apos;t confuse them</h2>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="alert alert-info flex-col gap-1.5">
              <p className="type-caption font-semibold text-info-text">
                This page: DHS Weighted Selection Rule
              </p>
              <p className="type-h4 text-text-primary">Effective Feb 27, 2026 (FY 2027 cap)</p>
              <p className="type-caption font-normal leading-relaxed text-text-secondary">
                Changes the H-1B registration lottery from random to wage-level weighted (Level I = 1×, II = 2×, III = 3×, IV = 4× entries). Does <strong className="text-text-primary">not</strong> change DOL percentile formulas.
              </p>
            </div>
            <div className="alert alert-warning flex-col gap-1.5">
              <p className="type-caption font-semibold text-warning-text">
                Separate rule: DOL Wage Percentile Rule
              </p>
              <p className="type-h4 text-text-primary">Effective Feb 9, 2027 (FY 2028 cap)</p>
              <p className="type-caption font-normal leading-relaxed text-text-secondary">
                Raises prevailing wage cutoffs from the 17th–67th percentiles to the 34th–88th percentiles (FR Doc. 2026-25225).{" "}
                <Link href="/wage-rule-2027" prefetch={false} className="font-semibold text-brand-primary underline underline-offset-2">
                  Read the Feb 9, 2027 guide
                </Link>
              </p>
            </div>
          </div>
          <p className="type-caption font-normal leading-relaxed text-text-muted">
            <strong className="text-text-primary">PERM / EB-3 note:</strong> Because DOL prevailing wage determinations (Form ETA-9141) use the same OEWS wage tables, the Feb 9, 2027 DOL percentile rule also affects PERM/EB-3 prevailing wages filed after its effective date.
          </p>
        </section>

        <section aria-labelledby="key-takeaways-heading">
          <h2 id="key-takeaways-heading" className="sr-only">
            Key Takeaways
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {KEY_TAKEAWAYS.map((takeaway) => {
              const Icon = takeaway.icon;
              return (
                <div key={takeaway.title} className="card-container p-5">
                  <div className="flex items-start gap-3.5">
                    <div className={`p-2.5 rounded-lg shrink-0 ${takeaway.bg}`}>
                      <Icon className={`w-5 h-5 ${takeaway.color}`} aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="type-h4">{takeaway.title}</h3>
                      <p className="type-body-sm text-text-muted mt-1 leading-relaxed">
                        {takeaway.desc}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section aria-labelledby="faq-list-heading" className="card-container overflow-hidden">
          <div className="bg-bg-subtle border-b border-border px-5 sm:px-6 py-3.5">
            <h2 id="faq-list-heading" className="type-h4">
              Frequently asked questions
            </h2>
          </div>
          <FaqAccordion items={FEDERAL_REGISTER_FAQ} />
        </section>

        <section aria-label="Related guides and benchmarks" className="card-container p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h2 className="type-h4">Explore wage thresholds &amp; SOC lookup tools</h2>
            <div className="flex flex-wrap gap-x-4 gap-y-1.5 type-caption font-semibold text-brand-primary">
              <Link href="/wage-levels-explained" prefetch={false} className="hover:underline">Level 1–4 guide</Link>
              <Link href="/wage-rule-2027" prefetch={false} className="hover:underline">Feb 9, 2027 DOL rule</Link>
              <Link href="/employers" prefetch={false} className="hover:underline">Employer SOC lookup</Link>
              <Link href="/soc/15-1252" prefetch={false} className="hover:underline">SOC 15-1252 wages</Link>
              <Link href="/cities/seattle-wa" prefetch={false} className="hover:underline">Seattle wages</Link>
            </div>
          </div>
          <Link href="/" prefetch={false} className="btn-primary whitespace-nowrap self-start sm:self-auto">
            Open Wage Map
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            faqJsonLd,
            buildBreadcrumbJsonLd([
              { name: "Home", path: "/" },
              { name: "FY 2027 & FY 2028 FAQ", path: "/faq" },
            ]),
          ]),
        }}
      />

      <SiteFooter />
    </main>
  );
}
