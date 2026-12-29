import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seoMetadata";

export const metadata: Metadata = buildPageMetadata({
  title: "H-1B Weighted Lottery FAQ (FY27 & FY28)",
  description:
    "Answers on H-1B weighted selection (1x–4x odds), salary-range minimums, multi-worksite rules, and how the Feb 9, 2027 DOL wage rule differs from FY 2027.",
  path: "/faq",
});

export default function FaqLayout({ children }: { children: React.ReactNode }) {
  return children;
}
