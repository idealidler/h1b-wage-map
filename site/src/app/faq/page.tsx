import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";
import FaqAccordion from "@/components/FaqAccordion";
import { FEDERAL_REGISTER_FAQ, FEDERAL_REGISTER_RULE_URL } from "@/lib/federalRegisterFaq";
import { Scale, UserCheck, ShieldAlert, CalendarClock, ExternalLink, FileText } from "lucide-react";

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
    <main id="main-content" tabIndex={-1} className="min-h-screen flex flex-col bg-[var(--background-alt)] font-sans">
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
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <SiteFooter />
    </main>
  );
}
