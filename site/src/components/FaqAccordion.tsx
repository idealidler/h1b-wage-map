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
    <div className="divide-y divide-border">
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
              className={`w-full text-left px-5 sm:px-6 py-4 flex items-start justify-between gap-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-border-focus ${
                isOpen ? "bg-brand-primary-muted/50" : "hover:bg-bg-main"
              }`}
            >
              <span
                className={`type-body font-semibold pr-4 transition-colors leading-snug ${
                  isOpen
                    ? "text-brand-primary"
                    : "text-text-primary group-hover:text-brand-primary"
                }`}
              >
                {item.q}
              </span>
              <span
                className={`p-1.5 rounded-[var(--radius-sm)] transition-all duration-200 shrink-0 ${
                  isOpen
                    ? "bg-brand-primary text-white"
                    : "bg-bg-subtle text-text-muted-strong group-hover:bg-bg-surface border border-border"
                }`}
              >
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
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
                  <div className="px-5 sm:px-6 pb-5 pt-1 bg-brand-primary-muted/50">
                    <p className="type-body-sm sm:text-base sm:leading-relaxed text-text-secondary max-w-[74ch]">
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
