import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "FY 2027 H-1B Rule FAQ",
  description:
    "Answers on the FY 2027 H-1B wage-weighted selection rule, OEWS wage level mapping, multi-location rules, and registration compliance.",
  alternates: {
    canonical: "/faq",
  },
  openGraph: {
    title: "FY 2027 H-1B Rule FAQ | H1B Wage Map",
    description:
      "Clear, actionable answers on the H-1B weighted selection process, OEWS wage mapping, and registration compliance.",
    url: "https://www.wagelevelh1b.com/faq",
    type: "website",
  },
};

export default function FaqLayout({ children }: { children: React.ReactNode }) {
  return children;
}
