"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Map as MapIcon,
  Building2,
  CircleHelp,
  Scale,
  Menu,
  X,
  ChevronDown,
  MapPin,
  Briefcase,
  BookOpen,
  Calculator,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useState, useEffect, useRef } from "react";
import BrandMark from "@/components/BrandMark";
import { WAGE_RULE_2027_PAGE_PATH } from "@/lib/wageRule2027";
import { LOTTERY_SIMULATOR_PATH } from "@/lib/lotterySimulator";

const browseItems = [
  {
    path: LOTTERY_SIMULATOR_PATH,
    label: "Lottery Odds Simulator",
    description: "Weighted odds, pool shifts & fallbacks",
    icon: Calculator,
  },
  {
    path: "/states",
    label: "Wages by State",
    description: "All 50 states + D.C. county medians",
    icon: MapPin,
  },
  {
    path: "/soc",
    label: "Top 50 SOC Codes",
    description: "Ranked by certified H-1B LCA filings",
    icon: Briefcase,
  },
  {
    path: "/wage-levels-explained",
    label: "Wage Levels Guide",
    description: "How Levels I–IV & percentiles work",
    icon: BookOpen,
  },
];

export default function Navbar() {
  const pathname = usePathname();
  const [hoveredPath, setHoveredPath] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [browseMenuOpen, setBrowseMenuOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const browseRef = useRef<HTMLDivElement>(null);
  const browseTriggerRef = useRef<HTMLButtonElement>(null);
  const mobileMenuTriggerRef = useRef<HTMLButtonElement>(null);
  const browseMenuOpenRef = useRef(browseMenuOpen);
  const mobileMenuOpenRef = useRef(mobileMenuOpen);

  useEffect(() => {
    browseMenuOpenRef.current = browseMenuOpen;
  }, [browseMenuOpen]);

  useEffect(() => {
    mobileMenuOpenRef.current = mobileMenuOpen;
  }, [mobileMenuOpen]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (browseMenuOpenRef.current) {
          setBrowseMenuOpen(false);
          browseTriggerRef.current?.focus();
        }
        if (mobileMenuOpenRef.current) {
          setMobileMenuOpen(false);
          mobileMenuTriggerRef.current?.focus();
        }
      }
    };
    const handleClickOutside = (event: PointerEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setMobileMenuOpen(false);
      }
      if (browseRef.current && !browseRef.current.contains(event.target as Node)) {
        setBrowseMenuOpen(false);
      }
    };
    const handlePopState = () => {
      setMobileMenuOpen(false);
      setBrowseMenuOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handleClickOutside);
    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handleClickOutside);
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  const isHomeActive = pathname === "/";
  const isEmployersActive = pathname === "/employers" || pathname.startsWith("/employers/");
  const isFaqActive = pathname === "/faq";
  const isRuleActive = pathname === WAGE_RULE_2027_PAGE_PATH;
  const isBrowseActive =
    pathname.startsWith(LOTTERY_SIMULATOR_PATH) ||
    pathname.startsWith("/states") ||
    pathname.startsWith("/soc") ||
    pathname.startsWith("/cities") ||
    pathname.startsWith("/wage-levels-explained");

  return (
    <nav
      ref={navRef}
      aria-label="Primary"
      className="sticky top-0 z-[var(--z-nav)] w-full border-b border-border bg-[var(--color-bg-floating)] backdrop-blur-xl transition-colors"
    >
      <div className="page-container h-[var(--nav-height)] flex items-center justify-between gap-4">
        {/* Brand */}
        <Link
          href="/"
          prefetch={false}
          onClick={() => {
            setMobileMenuOpen(false);
            setBrowseMenuOpen(false);
          }}
          className="flex items-center gap-2.5 group rounded-[var(--radius-md)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          title="H1B WageMap Home"
        >
          <BrandMark className="h-7 w-7 shrink-0 rounded-[var(--radius-md)] shadow-[var(--shadow-sm)] transition-transform duration-200 group-hover:scale-105" />
          <span className="whitespace-nowrap text-lg font-bold text-text-primary tracking-tight">
            H1B Wage<span className="text-text-muted font-medium">Map</span>
          </span>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden lg:flex items-center gap-1">
          {[
            { path: "/", label: "Wage Map", active: isHomeActive, icon: null },
            { path: "/employers", label: "Employer SOC", active: isEmployersActive, icon: Building2 },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                href={item.path}
                prefetch={false}
                onMouseEnter={() => setHoveredPath(item.path)}
                onMouseLeave={() => setHoveredPath(null)}
                aria-current={item.active ? "page" : undefined}
                className={`type-nav relative px-3.5 py-2 rounded-[var(--radius-md)] transition-colors z-10 flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                  item.active
                    ? "text-text-primary font-semibold"
                    : "text-text-muted hover:text-text-primary"
                }`}
              >
                {item.active && (
                  <motion.div
                    layoutId="navbar-active"
                    className="absolute inset-0 bg-bg-subtle rounded-[var(--radius-md)] -z-10"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  />
                )}
                {hoveredPath === item.path && !item.active && (
                  <motion.div
                    layoutId="navbar-hover"
                    className="absolute inset-0 bg-bg-main rounded-[var(--radius-md)] -z-10"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  />
                )}
                {Icon && <Icon className="w-4 h-4 opacity-80" aria-hidden="true" />}
                {item.label}
              </Link>
            );
          })}

          {/* Directories Dropdown */}
          <div ref={browseRef} className="relative">
            <button
              ref={browseTriggerRef}
              type="button"
              aria-expanded={browseMenuOpen}
              aria-controls="desktop-browse-menu"
              onClick={() => setBrowseMenuOpen((prev) => !prev)}
              onMouseEnter={() => setHoveredPath("browse")}
              onMouseLeave={() => setHoveredPath(null)}
              className={`type-nav relative px-3.5 py-2 rounded-[var(--radius-md)] transition-colors z-10 flex items-center gap-1 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                isBrowseActive || browseMenuOpen
                  ? "text-text-primary font-semibold"
                  : "text-text-muted hover:text-text-primary"
              }`}
            >
              {isBrowseActive && (
                <motion.div
                  layoutId="navbar-active"
                  className="absolute inset-0 bg-bg-subtle rounded-[var(--radius-md)] -z-10"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                />
              )}
              {hoveredPath === "browse" && !isBrowseActive && (
                <motion.div
                  layoutId="navbar-hover"
                  className="absolute inset-0 bg-bg-main rounded-[var(--radius-md)] -z-10"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                />
              )}
              <span>Directories</span>
              <ChevronDown
                className={`h-3.5 w-3.5 opacity-75 transition-transform duration-150 ${browseMenuOpen ? "rotate-180" : ""}`}
                aria-hidden="true"
              />
            </button>

            <AnimatePresence>
              {browseMenuOpen && (
                <motion.div
                  id="desktop-browse-menu"
                  initial={{ opacity: 0, y: -4, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.12 } }}
                  transition={{ duration: 0.15, ease: "easeOut" }}
                  className="absolute right-0 top-full mt-2 w-72 rounded-[var(--radius-lg)] border border-border bg-bg-surface p-1.5 shadow-[var(--shadow-floating)] z-[var(--z-dropdown)]"
                >
                  {browseItems.map((item) => {
                    const Icon = item.icon;
                    const active = pathname === item.path || pathname.startsWith(`${item.path}/`);
                    const isExact = pathname === item.path;
                    return (
                      <Link
                        key={item.path}
                        href={item.path}
                        prefetch={false}
                        aria-current={isExact ? "page" : undefined}
                        onClick={() => setBrowseMenuOpen(false)}
                        className={`flex items-start gap-3 rounded-[var(--radius-md)] px-3 py-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                          active
                            ? "bg-brand-primary-muted text-brand-primary"
                            : "hover:bg-bg-main text-text-primary"
                        }`}
                      >
                        <div
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] border ${
                            active
                              ? "border-brand-primary-border bg-bg-surface text-brand-primary"
                              : "border-border bg-bg-main text-text-muted"
                          }`}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold leading-snug">{item.label}</p>
                          <p className="type-caption font-normal text-text-muted leading-snug">
                            {item.description}
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <Link
            href="/faq"
            prefetch={false}
            onMouseEnter={() => setHoveredPath("/faq")}
            onMouseLeave={() => setHoveredPath(null)}
            aria-current={isFaqActive ? "page" : undefined}
            className={`type-nav relative px-3.5 py-2 rounded-[var(--radius-md)] transition-colors z-10 flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
              isFaqActive
                ? "text-text-primary font-semibold"
                : "text-text-muted hover:text-text-primary"
            }`}
          >
            {isFaqActive && (
              <motion.div
                layoutId="navbar-active"
                className="absolute inset-0 bg-bg-subtle rounded-[var(--radius-md)] -z-10"
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
              />
            )}
            {hoveredPath === "/faq" && !isFaqActive && (
              <motion.div
                layoutId="navbar-hover"
                className="absolute inset-0 bg-bg-main rounded-[var(--radius-md)] -z-10"
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
              />
            )}
            <CircleHelp className="w-4 h-4 opacity-80" aria-hidden="true" />
            FAQ
          </Link>

          <div className="mx-1.5 h-5 w-px bg-border" aria-hidden="true" />

          <Link
            href={WAGE_RULE_2027_PAGE_PATH}
            prefetch={false}
            aria-current={isRuleActive ? "page" : undefined}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-control)] border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
              isRuleActive
                ? "border-brand-primary bg-brand-primary-muted text-brand-primary"
                : "border-border bg-bg-surface text-text-primary hover:border-brand-primary hover:text-brand-primary"
            }`}
          >
            <Scale className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
            <span>2027 Rule</span>
          </Link>
        </div>

        {/* Mobile Actions */}
        <div className="flex items-center gap-2 lg:hidden shrink-0">
          {isHomeActive ? (
            <Link
              href="/employers"
              prefetch={false}
              onClick={() => setMobileMenuOpen(false)}
              className="btn-primary btn-sm whitespace-nowrap"
            >
              <Building2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Employer SOC
            </Link>
          ) : (
            <Link
              href="/"
              prefetch={false}
              onClick={() => setMobileMenuOpen(false)}
              className="btn-primary btn-sm whitespace-nowrap"
            >
              <MapIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Wage Map
            </Link>
          )}
          <button
            ref={mobileMenuTriggerRef}
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-menu"
            className="btn-icon-sm min-h-[44px] min-w-[44px] text-text-primary hover:bg-bg-subtle"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            id="mobile-nav-menu"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
            className="lg:hidden border-t border-border bg-bg-surface px-4 py-3 shadow-[var(--shadow-floating)]"
          >
            <div className="flex flex-col gap-1">
              {[
                { path: "/", label: "Wage Map", active: isHomeActive, icon: MapIcon },
                { path: "/employers", label: "Employer SOC Lookup", active: isEmployersActive, icon: Building2 },
                { path: "/faq", label: "FY 2027 & FY 2028 FAQ", active: isFaqActive, icon: CircleHelp },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.path}
                    href={item.path}
                    prefetch={false}
                    aria-current={item.active ? "page" : undefined}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex min-h-[44px] items-center gap-3 rounded-[var(--radius-md)] px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                      item.active
                        ? "bg-bg-subtle text-text-primary"
                        : "text-text-muted hover:bg-bg-main hover:text-text-primary"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    {item.label}
                  </Link>
                );
              })}

              <div className="mt-2 border-t border-border pt-2">
                <p className="type-caption px-3.5 pb-1 font-semibold text-text-muted">
                  Directories &amp; Guides
                </p>
                {browseItems.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.path || pathname.startsWith(`${item.path}/`);
                  const isExact = pathname === item.path;
                  return (
                    <Link
                      key={item.path}
                      href={item.path}
                      prefetch={false}
                      aria-current={isExact ? "page" : undefined}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex min-h-[44px] items-center gap-3 rounded-[var(--radius-md)] px-3.5 py-2.5 text-sm font-medium transition-colors ${
                        active
                          ? "bg-brand-primary-muted text-brand-primary font-semibold"
                          : "text-text-muted hover:bg-bg-main hover:text-text-primary"
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>

              <Link
                href={WAGE_RULE_2027_PAGE_PATH}
                prefetch={false}
                aria-current={isRuleActive ? "page" : undefined}
                onClick={() => setMobileMenuOpen(false)}
                className={`mt-2 flex min-h-[46px] items-center justify-between gap-3 rounded-[var(--radius-md)] border px-3.5 py-2.5 text-left text-sm font-semibold transition-colors ${
                  isRuleActive
                    ? "border-brand-primary bg-brand-primary-muted text-brand-primary"
                    : "border-border bg-bg-main text-text-primary hover:border-brand-primary"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Scale className="h-4 w-4 shrink-0 text-brand-primary" aria-hidden="true" />
                  <span>2027 Wage Rule Guide</span>
                </span>
                <span className="badge badge-primary">
                  Feb 9
                </span>
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
