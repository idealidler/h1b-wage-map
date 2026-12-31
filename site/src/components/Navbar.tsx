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
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useState, useEffect, useRef } from "react";
import BrandMark from "@/components/BrandMark";
import { WAGE_RULE_2027_PAGE_PATH } from "@/lib/wageRule2027";

const browseItems = [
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
  const isEmployersActive = pathname === "/employers";
  const isFaqActive = pathname === "/faq";
  const isRuleActive = pathname === WAGE_RULE_2027_PAGE_PATH;
  const isBrowseActive =
    pathname.startsWith("/states") ||
    pathname.startsWith("/soc") ||
    pathname.startsWith("/cities") ||
    pathname.startsWith("/wage-levels-explained");

  return (
    <nav
      ref={navRef}
      aria-label="Primary"
      className="sticky top-0 z-[100] w-full border-b border-[var(--border-subtle)] bg-white/90 backdrop-blur-xl transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-4">
        {/* Brand */}
        <Link
          href="/"
          prefetch={false}
          onClick={() => {
            setMobileMenuOpen(false);
            setBrowseMenuOpen(false);
          }}
          className="flex items-center gap-2.5 group rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]"
          title="H1B WageMap Home"
        >
          <BrandMark className="h-7 w-7 shrink-0 rounded-lg shadow-[0_2px_8px_rgba(15,29,48,0.18)] transition-transform duration-200 group-hover:scale-105" />
          <span className="whitespace-nowrap text-[17px] font-bold text-[var(--foreground)] tracking-[-0.02em]">
            H1B Wage<span className="text-[var(--foreground-muted)] font-medium">Map</span>
          </span>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden md:flex items-center gap-1">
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
                className={`relative px-3.5 py-2 rounded-lg text-sm font-medium transition-colors z-10 flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] ${
                  item.active
                    ? "text-[var(--foreground)] font-semibold"
                    : "text-[var(--foreground-muted)] hover:text-[var(--foreground)]"
                }`}
              >
                {item.active && (
                  <motion.div
                    layoutId="navbar-active"
                    className="absolute inset-0 bg-[var(--surface-muted)] rounded-lg -z-10"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  />
                )}
                {hoveredPath === item.path && !item.active && (
                  <motion.div
                    layoutId="navbar-hover"
                    className="absolute inset-0 bg-[var(--background-alt)] rounded-lg -z-10"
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
              className={`relative px-3.5 py-2 rounded-lg text-sm font-medium transition-colors z-10 flex items-center gap-1 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] ${
                isBrowseActive || browseMenuOpen
                  ? "text-[var(--foreground)] font-semibold"
                  : "text-[var(--foreground-muted)] hover:text-[var(--foreground)]"
              }`}
            >
              {isBrowseActive && (
                <motion.div
                  layoutId="navbar-active"
                  className="absolute inset-0 bg-[var(--surface-muted)] rounded-lg -z-10"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                />
              )}
              {hoveredPath === "browse" && !isBrowseActive && (
                <motion.div
                  layoutId="navbar-hover"
                  className="absolute inset-0 bg-[var(--background-alt)] rounded-lg -z-10"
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
                  className="absolute right-0 top-full mt-2 w-72 rounded-xl border border-[var(--border-subtle)] bg-white p-1.5 shadow-[var(--shadow-floating)] z-[110]"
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
                        className={`flex items-start gap-3 rounded-lg px-3 py-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] ${
                          active
                            ? "bg-[var(--brand-primary-muted)] text-[var(--brand-primary)]"
                            : "hover:bg-[var(--background-alt)] text-[var(--foreground)]"
                        }`}
                      >
                        <div
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                            active
                              ? "border-[var(--brand-primary)]/20 bg-white text-[var(--brand-primary)]"
                              : "border-[var(--border-subtle)] bg-[var(--background-alt)] text-[var(--foreground-muted)]"
                          }`}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold leading-snug">{item.label}</p>
                          <p className="text-xs font-normal text-[var(--foreground-muted)] leading-snug">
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
            className={`relative px-3.5 py-2 rounded-lg text-sm font-medium transition-colors z-10 flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] ${
              isFaqActive
                ? "text-[var(--foreground)] font-semibold"
                : "text-[var(--foreground-muted)] hover:text-[var(--foreground)]"
            }`}
          >
            {isFaqActive && (
              <motion.div
                layoutId="navbar-active"
                className="absolute inset-0 bg-[var(--surface-muted)] rounded-lg -z-10"
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
              />
            )}
            {hoveredPath === "/faq" && !isFaqActive && (
              <motion.div
                layoutId="navbar-hover"
                className="absolute inset-0 bg-[var(--background-alt)] rounded-lg -z-10"
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
              />
            )}
            <CircleHelp className="w-4 h-4 opacity-80" aria-hidden="true" />
            FAQ
          </Link>

          <div className="mx-1.5 h-5 w-px bg-[var(--border-subtle)]" aria-hidden="true" />

          <Link
            href={WAGE_RULE_2027_PAGE_PATH}
            prefetch={false}
            aria-current={isRuleActive ? "page" : undefined}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] ${
              isRuleActive
                ? "border-[var(--brand-primary)] bg-[var(--brand-primary-muted)] text-[var(--brand-primary)]"
                : "border-[var(--border-subtle)] bg-white text-[var(--foreground)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
            }`}
          >
            <Scale className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
            <span>2027 Rule</span>
          </Link>
        </div>

        {/* Mobile Actions */}
        <div className="flex items-center gap-2 md:hidden shrink-0">
          {isHomeActive ? (
            <Link
              href="/employers"
              prefetch={false}
              onClick={() => setMobileMenuOpen(false)}
              className="whitespace-nowrap inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-white bg-[var(--foreground)] px-3.5 py-2 rounded-lg hover:bg-slate-800 transition-colors"
            >
              <Building2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Employer SOC
            </Link>
          ) : (
            <Link
              href="/"
              prefetch={false}
              onClick={() => setMobileMenuOpen(false)}
              className="whitespace-nowrap inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-white bg-[var(--foreground)] px-3.5 py-2 rounded-lg hover:bg-slate-800 transition-colors"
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
            className="flex min-h-[44px] min-w-[44px] items-center justify-center text-[var(--foreground)] hover:bg-[var(--surface-muted)] rounded-lg transition-colors"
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
            className="md:hidden border-t border-[var(--border-subtle)] bg-white px-4 py-3 shadow-[var(--shadow-floating)]"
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
                    className={`flex min-h-[44px] items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                      item.active
                        ? "bg-[var(--surface-muted)] text-[var(--foreground)]"
                        : "text-[var(--foreground-muted)] hover:bg-[var(--background-alt)] hover:text-[var(--foreground)]"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    {item.label}
                  </Link>
                );
              })}

              <div className="mt-2 border-t border-[var(--border-subtle)] pt-2">
                <p className="px-3.5 pb-1 text-xs font-semibold text-[var(--foreground-muted)]">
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
                      className={`flex min-h-[44px] items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                        active
                          ? "bg-[var(--brand-primary-muted)] text-[var(--brand-primary)] font-semibold"
                          : "text-[var(--foreground-muted)] hover:bg-[var(--background-alt)] hover:text-[var(--foreground)]"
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
                className={`mt-2 flex min-h-[46px] items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left text-sm font-semibold transition-colors ${
                  isRuleActive
                    ? "border-[var(--brand-primary)] bg-[var(--brand-primary-muted)] text-[var(--brand-primary)]"
                    : "border-[var(--border-subtle)] bg-[var(--background-alt)] text-[var(--foreground)] hover:border-[var(--brand-primary)]"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Scale className="h-4 w-4 shrink-0 text-[var(--brand-primary)]" aria-hidden="true" />
                  <span>2027 Wage Rule Guide</span>
                </span>
                <span className="rounded bg-white px-2 py-0.5 text-[11px] font-semibold text-[var(--brand-primary)] border border-[var(--border-subtle)]">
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
