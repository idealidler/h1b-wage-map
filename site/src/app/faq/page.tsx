import Link from "next/link";
import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";
import FaqAccordion from "@/components/FaqAccordion";
import { FEDERAL_REGISTER_FAQ, FEDERAL_REGISTER_RULE_URL } from "@/lib/federalRegisterFaq";
import { buildBreadcrumbJsonLd } from "@/lib/seoSchemas";
import { ArrowRight, Scale, UserCheck, ShieldAlert, CalendarClock, ExternalLink, FileText, GitCompare } from "lucide-react";

const KEY_TAKEAWAYS = [
  {
    icon: Scale,
    title: "The Weighted Lottery",
    desc: "The purely random lottery is replaced with a wage-weighted system. Beneficiaries receive 1 to 4 entries based on their OEWS wage level (Level IV = 4 entries, Level I = 1 entry).",
    color: "text-[var(--brand-primary)]",
    bg: "bg-[var(--brand-primary-muted)]",
    border: "border-blue-200",
  },
  {
    icon: UserCheck,
    title: "Unique Beneficiaries Only",
    desc: "Each individual is entered into the lottery pool only once. Filing multiple registrations across different employers does not improve selection odds.",
    color: "text-[var(--brand-accent)]",
    bg: "bg-amber-50",
    border: "border-amber-200",
  },
  {
    icon: ShieldAlert,
    title: "Strict Compliance",
    desc: "Registrations must represent a genuine, bona fide job offer. The final petition must strictly match the registration details (SOC, location, and wage level).",
    color: "text-[var(--brand-warning)]",
    bg: "bg-red-50",
    border: "border-red-200",
  },
  {
    icon: CalendarClock,
    title: "FY 2027 Timeline",
    desc: "The final rule takes effect on February 27, 2026, and will govern the FY2027 cap season. Registration dates will be announced 30 days in advance.",
    color: "text-[var(--brand-success)]",
    bg: "bg-emerald-50",
    border: "border-emerald-200",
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
    <main id="main-content" tabIndex={-1} className="min-h-dvh flex flex-col bg-[var(--background-alt)] font-sans">
      <Navbar />

      <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 py-8 sm:py-12 flex-grow flex flex-col gap-6">
        <section className="text-center space-y-4 mb-4">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-100 text-[var(--brand-primary)] text-xs font-bold uppercase tracking-widest shadow-sm">
            <FileText className="w-3.5 h-3.5" aria-hidden="true" /> Policy Research
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-[var(--foreground)] tracking-tight">
            FY 2027 H-1B Rule FAQ
          </h1>
          <p className="text-base sm:text-lg text-[var(--foreground-muted)] max-w-2xl mx-auto font-medium leading-relaxed">
            Clear, actionable answers on the new weighted selection process, wage mapping, and compliance requirements based on the official DHS ruling.
          </p>
          <a
            href={FEDERAL_REGISTER_RULE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 mt-4 px-5 py-2.5 rounded-xl bg-white border border-[var(--border-subtle)] text-sm font-bold text-[var(--foreground)] hover:text-[var(--brand-primary)] hover:border-[var(--brand-primary)] hover:shadow-md transition-all duration-300"
          >
            Read Official Federal Register Document
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
          </a>
        </section>

        <section aria-labelledby="two-rules-heading" className="rounded-2xl border border-amber-200/90 bg-amber-50/70 p-5 sm:p-6 shadow-xs space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-amber-900">
            <GitCompare className="h-4 w-4 text-amber-700" aria-hidden="true" />
            <h2 id="two-rules-heading">Two Different Rules &mdash; Don&apos;t Confuse Them</h2>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-blue-200/80 bg-white p-4 space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--brand-primary)]">
                This Page &middot; DHS Weighted Selection Rule
              </p>
              <p className="text-sm font-bold text-[var(--foreground)]">Effective Feb 27, 2026 (FY 2027 cap)</p>
              <p className="text-xs font-medium leading-relaxed text-[var(--foreground-muted)]">
                Changes the H-1B registration lottery from random to wage-level weighted (Level I = 1×, II = 2×, III = 3×, IV = 4× entries). Does <strong>not</strong> change DOL percentile formulas.
              </p>
            </div>
            <div className="rounded-xl border border-amber-300/80 bg-white p-4 space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                Separate Rule &middot; DOL Wage Percentile Rule
              </p>
              <p className="text-sm font-bold text-[var(--foreground)]">Effective Feb 9, 2027 (FY 2028 cap)</p>
              <p className="text-xs font-medium leading-relaxed text-[var(--foreground-muted)]">
                Raises prevailing wage cutoffs from the 17th–67th percentiles to the 34th–88th percentiles (FR Doc. 2026-25225).{" "}
                <Link href="/wage-rule-2027" prefetch={false} className="font-bold text-[var(--brand-primary)] underline underline-offset-2">
                  Read the Feb 9, 2027 guide
                </Link>
              </p>
            </div>
          </div>
          <p className="text-xs font-medium leading-relaxed text-amber-950">
            <strong>PERM / EB-3 note:</strong> Because DOL prevailing wage determinations (Form ETA-9141) use the same OEWS wage tables, the Feb 9, 2027 DOL percentile rule also affects PERM/EB-3 prevailing wages filed after its effective date.
          </p>
        </section>

        <section aria-labelledby="key-takeaways-heading" className="space-y-3">
          <h2 id="key-takeaways-heading" className="sr-only">
            Key Takeaways
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {KEY_TAKEAWAYS.map((takeaway) => {
              const Icon = takeaway.icon;
              return (
                <div key={takeaway.title} className="bg-white rounded-2xl border border-[var(--border-subtle)] p-5 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-start gap-4">
                    <div className={`p-3 rounded-xl border ${takeaway.bg} ${takeaway.border}`}>
                      <Icon className={`w-6 h-6 ${takeaway.color}`} aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="font-bold text-[var(--foreground)] text-[17px]">{takeaway.title}</h3>
                      <p className="text-sm text-[var(--foreground-muted)] font-medium mt-1.5 leading-relaxed">
                        {takeaway.desc}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section aria-labelledby="faq-list-heading" className="mt-4 rounded-3xl border border-[var(--border-subtle)] bg-white overflow-hidden shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
          <div className="bg-[var(--surface-muted)] border-b border-[var(--border-subtle)] px-6 py-4">
            <h2 id="faq-list-heading" className="font-bold text-[var(--foreground)] uppercase tracking-widest text-xs">
              Frequently Asked Questions
            </h2>
          </div>
          <FaqAccordion items={FEDERAL_REGISTER_FAQ} />
        </section>
        <section aria-label="Related guides and benchmarks" className="card-container p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-[var(--foreground)]">Explore wage thresholds &amp; SOC lookup tools</h2>
            <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-bold text-[var(--brand-primary)]">
              <Link href="/wage-levels-explained" prefetch={false} className="hover:underline">Level 1–4 Salary Guide</Link>
              <Link href="/wage-rule-2027" prefetch={false} className="hover:underline">Feb 9, 2027 DOL Rule</Link>
              <Link href="/employers" prefetch={false} className="hover:underline">Employer SOC Lookup</Link>
              <Link href="/soc/15-1252" prefetch={false} className="hover:underline">SOC 15-1252 Wages</Link>
              <Link href="/cities/seattle-wa" prefetch={false} className="hover:underline">Seattle Wages</Link>
            </div>
          </div>
          <Link href="/" prefetch={false} className="btn-primary gap-1.5 whitespace-nowrap text-xs sm:text-sm self-start sm:self-auto">
            Open Wage Map
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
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
