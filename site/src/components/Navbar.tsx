"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Map as MapIcon, Building2, CircleHelp, Megaphone, Menu, X, ChevronDown, MapPin, Briefcase } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useState, useEffect, useRef } from "react";
import BrandMark from "@/components/BrandMark";
import { WAGE_RULE_2027_PAGE_PATH } from "@/lib/wageRule2027";

const navItems = [
  { path: "/", label: "Wage Map", icon: null },
  { path: "/employers", label: "Find SOC by Employer", icon: Building2 },
  { path: "/faq", label: "FAQ", icon: CircleHelp },
];

const browseItems = [
  {
    path: "/states",
    label: "Wages by State (50 + D.C.)",
    description: "County thresholds & state medians",
    icon: MapPin,
  },
  {
    path: "/soc",
    label: "Top 50 H-1B SOC Codes",
    description: "National & state medians by LCA filings",
    icon: Briefcase,
  },
];

export default function Navbar() {
  const pathname = usePathname();
  const [hoveredPath, setHoveredPath] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [browseMenuOpen, setBrowseMenuOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const browseRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
        setBrowseMenuOpen(false);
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

  const getIsActive = (itemPath: string) => pathname === itemPath;
  const isBrowseActive = pathname.startsWith("/states") || pathname.startsWith("/soc");

  return (
    <nav
      ref={navRef}
      aria-label="Primary"
      className="sticky top-0 z-[100] w-full border-b border-[var(--border-subtle)] bg-white/80 backdrop-blur-xl transition-all"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        
        {/* Logo */}
        <Link
          href="/"
          prefetch={false}
          className="flex items-center gap-2.5 group rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]"
          title="Interactive Salary Explorer"
        >
          <BrandMark className="h-7 w-7 shrink-0 rounded-lg shadow-[0_2px_10px_rgba(15,23,42,0.2)] transition-transform duration-300 group-hover:scale-105" />
          <span className="whitespace-nowrap text-lg font-bold text-[var(--foreground)] tracking-tight">
            H1B Wage<span className="text-[var(--foreground-muted)] font-medium">Map</span>
          </span>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden md:flex items-center gap-1">
          {navItems.slice(0, 2).map((item) => {
            const isActive = getIsActive(item.path);
            const Icon = item.icon;

            return (
              <Link
                key={item.path}
                href={item.path}
                prefetch={false}
                onMouseEnter={() => setHoveredPath(item.path)}
                onMouseLeave={() => setHoveredPath(null)}
                className={`relative px-3.5 py-2 rounded-full text-sm font-medium transition-colors z-10 flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] ${
                  isActive ? "text-[var(--foreground)]" : "text-[var(--foreground-muted)] hover:text-[var(--foreground)]"
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="navbar-active"
                    className="absolute inset-0 bg-[var(--surface-muted)] rounded-full -z-10 border border-[var(--border-subtle)] shadow-sm"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
                {hoveredPath === item.path && !isActive && (
                  <motion.div
                    layoutId="navbar-hover"
                    className="absolute inset-0 bg-[var(--background-alt)] rounded-full -z-10"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
                
                {Icon && <Icon className="w-4 h-4" aria-hidden="true" />}
                {item.label}
              </Link>
            );
          })}

          {/* Browse Dropdown (States + Top 50 SOCs) */}
          <div ref={browseRef} className="relative">
            <button
              type="button"
              aria-expanded={browseMenuOpen}
              aria-controls="desktop-browse-menu"
              onClick={() => setBrowseMenuOpen((prev) => !prev)}
              onMouseEnter={() => setHoveredPath("browse")}
              onMouseLeave={() => setHoveredPath(null)}
              className={`relative px-3.5 py-2 rounded-full text-sm font-medium transition-colors z-10 flex items-center gap-1 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] ${
                isBrowseActive || browseMenuOpen
                  ? "text-[var(--foreground)]"
                  : "text-[var(--foreground-muted)] hover:text-[var(--foreground)]"
              }`}
            >
              {isBrowseActive && (
                <motion.div
                  layoutId="navbar-active"
                  className="absolute inset-0 bg-[var(--surface-muted)] rounded-full -z-10 border border-[var(--border-subtle)] shadow-sm"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
              {hoveredPath === "browse" && !isBrowseActive && (
                <motion.div
                  layoutId="navbar-hover"
                  className="absolute inset-0 bg-[var(--background-alt)] rounded-full -z-10"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
              <span>Browse</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-150 ${browseMenuOpen ? "rotate-180" : ""}`}
                aria-hidden="true"
              />
            </button>

            <AnimatePresence>
              {browseMenuOpen && (
                <motion.div
                  id="desktop-browse-menu"
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.12 } }}
                  transition={{ type: "spring", stiffness: 420, damping: 30 }}
                  className="absolute right-0 top-full mt-2 w-72 rounded-2xl border border-[var(--border-subtle)] bg-white p-1.5 shadow-[var(--shadow-floating)] z-[110]"
                >
                  <p className="px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--foreground-muted)]">
                    Wage Directories
                  </p>
                  {browseItems.map((item) => {
                    const Icon = item.icon;
                    const active = pathname === item.path || pathname.startsWith(`${item.path}/`);
                    return (
                      <Link
                        key={item.path}
                        href={item.path}
                        prefetch={false}
                        onClick={() => setBrowseMenuOpen(false)}
                        className={`flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] ${
                          active
                            ? "bg-[var(--brand-primary-muted)] text-[var(--brand-primary)]"
                            : "hover:bg-[var(--background-alt)] text-[var(--foreground)]"
                        }`}
                      >
                        <div
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                            active
                              ? "border-blue-200 bg-white text-[var(--brand-primary)]"
                              : "border-[var(--border-subtle)] bg-[var(--surface-muted)] text-[var(--foreground-muted)]"
                          }`}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold leading-snug">{item.label}</p>
                          <p className="text-xs font-medium text-[var(--foreground-muted)] leading-snug">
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

          {navItems.slice(2).map((item) => {
            const isActive = getIsActive(item.path);
            const Icon = item.icon;

            return (
              <Link
                key={item.path}
                href={item.path}
                prefetch={false}
                onMouseEnter={() => setHoveredPath(item.path)}
                onMouseLeave={() => setHoveredPath(null)}
                className={`relative px-3.5 py-2 rounded-full text-sm font-medium transition-colors z-10 flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] ${
                  isActive ? "text-[var(--foreground)]" : "text-[var(--foreground-muted)] hover:text-[var(--foreground)]"
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="navbar-active"
                    className="absolute inset-0 bg-[var(--surface-muted)] rounded-full -z-10 border border-[var(--border-subtle)] shadow-sm"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
                {hoveredPath === item.path && !isActive && (
                  <motion.div
                    layoutId="navbar-hover"
                    className="absolute inset-0 bg-[var(--background-alt)] rounded-full -z-10"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
                
                {Icon && <Icon className="w-4 h-4" aria-hidden="true" />}
                {item.label}
              </Link>
            );
          })}

          <Link
            href={WAGE_RULE_2027_PAGE_PATH}
            prefetch={false}
            className={`ml-1.5 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
              pathname === WAGE_RULE_2027_PAGE_PATH
                ? "border-amber-400 bg-amber-100 text-amber-950 shadow-sm"
                : "border-amber-300/80 bg-amber-50/90 text-amber-950 hover:border-amber-400 hover:bg-amber-100"
            }`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
            <span>2027 Wage Rule</span>
          </Link>
        </div>

        {/* Mobile Actions */}
        <div className="flex items-center gap-2 sm:gap-3 md:hidden shrink-0">
          {pathname === "/" ? (
            <Link
              href="/employers"
              prefetch={false}
              onClick={() => setMobileMenuOpen(false)}
              className="whitespace-nowrap flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-white bg-[var(--foreground)] px-3.5 py-2 rounded-full shadow-md hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--foreground)]"
            >
              <Building2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Employer SOC
            </Link>
          ) : (
            <Link
              href="/"
              prefetch={false}
              onClick={() => setMobileMenuOpen(false)}
              className="whitespace-nowrap flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-white bg-[var(--foreground)] px-3.5 py-2 rounded-full shadow-md hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--foreground)]"
            >
              <MapIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Wage Map
            </Link>
          )}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-menu"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center text-[var(--foreground-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)] rounded-full transition-colors border border-transparent"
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
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="md:hidden border-t border-[var(--border-subtle)] bg-white/95 backdrop-blur-xl px-4 py-3 shadow-lg"
          >
            <div className="flex flex-col gap-1">
              {navItems.map((item) => {
                const isActive = getIsActive(item.path);
                const Icon = item.icon ?? MapIcon;

                return (
                  <Link
                    key={item.path}
                    href={item.path}
                    prefetch={false}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                      isActive
                        ? "bg-[var(--surface-muted)] text-[var(--foreground)] border border-[var(--border-subtle)]"
                        : "text-[var(--foreground-muted)] hover:bg-[var(--background-alt)] hover:text-[var(--foreground)]"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    {item.label}
                  </Link>
                );
              })}

              <div className="mt-1.5 border-t border-[var(--border-subtle)] pt-2">
                <p className="px-3.5 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--foreground-muted)]">
                  Browse Directories
                </p>
                {browseItems.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.path || pathname.startsWith(`${item.path}/`);
                  return (
                    <Link
                      key={item.path}
                      href={item.path}
                      prefetch={false}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                        active
                          ? "bg-[var(--brand-primary-muted)] text-[var(--brand-primary)]"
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
                onClick={() => setMobileMenuOpen(false)}
                className={`mt-1 flex min-h-[44px] items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                  pathname === WAGE_RULE_2027_PAGE_PATH
                    ? "border-amber-400 bg-amber-100 text-amber-950"
                    : "border-amber-200/80 bg-amber-50/80 text-amber-950 hover:bg-amber-100"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Megaphone className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                  <span>All about 2027 Wage Rule</span>
                </span>
                <span className="rounded-md bg-white/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-900">
                  March Lottery
                </span>
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}