"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import type { FaqItem } from "@/lib/federalRegisterFaq";

interface FaqAccordionProps {
  items: FaqItem[];
}

export default function FaqAccordion({ items }: FaqAccordionProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggleFaq = (index: number) => {
    setOpenIndex((current) => (current === index ? null : index));
  };

  return (
    <div className="divide-y divide-[var(--border-subtle)]">
      {items.map((item, idx) => {
        const isOpen = openIndex === idx;
        const buttonId = `faq-question-${idx}`;
        const panelId = `faq-answer-${idx}`;

        return (
          <div key={item.q} className="group">
            <button
              id={buttonId}
              type="button"
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={() => toggleFaq(idx)}
              className={`w-full text-left px-5 sm:px-6 py-4 flex items-start justify-between gap-4 transition-colors ${
                isOpen ? "bg-[var(--brand-primary-muted)]/35" : "hover:bg-[var(--background-alt)]"
              }`}
            >
              <span
                className={`font-semibold text-[15px] sm:text-base pr-4 transition-colors leading-snug ${
                  isOpen
                    ? "text-[var(--brand-primary)]"
                    : "text-[var(--foreground)] group-hover:text-[var(--brand-primary)]"
                }`}
              >
                {item.q}
              </span>
              <span
                className={`p-1 rounded-md transition-all duration-300 shrink-0 ${
                  isOpen
                    ? "bg-[var(--brand-primary)] text-white"
                    : "bg-[var(--surface-muted)] text-[var(--foreground-muted)] group-hover:bg-white border border-[var(--border-subtle)]"
                }`}
              >
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
                  aria-hidden="true"
                />
              </span>
            </button>

            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3, ease: [0.04, 0.62, 0.23, 0.98] }}
                  className="overflow-hidden"
                >
                  <div className="px-5 sm:px-6 pb-5 pt-1 bg-[var(--brand-primary-muted)]/35">
                    <p className="text-sm sm:text-[15px] text-[var(--foreground-secondary)] leading-relaxed max-w-[74ch]">
                      {item.a}
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
