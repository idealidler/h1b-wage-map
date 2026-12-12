"use client";

import type { ReactNode } from "react";
import { openWageRuleAnnouncement } from "@/lib/wageRule2027";

interface WageRuleTriggerProps {
  children: ReactNode;
  className?: string;
  title?: string;
  onBeforeOpen?: () => void;
}

/** Client trigger button that reopens the 2027 H-1B Wage Rule announcement modal on demand. */
export default function WageRuleTrigger({
  children,
  className,
  title = "View the February 9, 2027 H-1B Wage Rule announcement",
  onBeforeOpen,
}: WageRuleTriggerProps) {
  return (
    <button
      type="button"
      onClick={() => {
        onBeforeOpen?.();
        openWageRuleAnnouncement();
      }}
      title={title}
      className={className}
    >
      {children}
    </button>
  );
}
