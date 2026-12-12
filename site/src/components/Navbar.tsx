"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Map as MapIcon, Building2, CircleHelp, Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useState, useEffect, useRef } from "react";

const navItems = [
  { path: "/", label: "Wage Map", icon: null },
  { path: "/#find-soc-employer", label: "Find SOC by Employer", icon: Building2 },
  { path: "/faq", label: "FAQ", icon: CircleHelp },
];

export default function Navbar() {
  const pathname = usePathname();
  const [hoveredPath, setHoveredPath] = useState<string | null>(null);
  const [activeHash, setActiveHash] = useState<string>("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const handleHashChange = () => setActiveHash(window.location.hash);
    
    const handleScroll = () => {
      if (window.location.pathname !== "/") return;
      
      const employerSection = document.getElementById("find-soc-employer");
      if (employerSection) {
        const rect = employerSection.getBoundingClientRect();
        if (rect.top <= window.innerHeight * 0.6 && rect.bottom >= 0) {
          setActiveHash("#find-soc-employer");
        } else {
          setActiveHash("");
        }
      }
    };

    window.addEventListener("hashchange", handleHashChange);
    window.addEventListener("scroll", handleScroll, { passive: true });
    
    // Strict sync on mount and pathname change
    if (pathname === "/") {
        handleScroll();
        if (window.location.hash) {
          const hash = window.location.hash;
          setTimeout(() => setActiveHash(hash), 0);
        }
    } else {
      setTimeout(() => setActiveHash(""), 0); // Instantly clear hash highlight if not on home page
    }

    return () => {
      window.removeEventListener("hashchange", handleHashChange);
      window.removeEventListener("scroll", handleScroll);
    };
  }, [pathname]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    const handleClickOutside = (event: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setMobileMenuOpen(false);
      }
    };
    const handlePopState = () => setMobileMenuOpen(false);

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  const markEmployerIntent = () => {
    if (typeof window === "undefined") return;
    window.sessionStorage.setItem("focus-employer-soc", "1");
    // If we are already on the home page, trigger the scroll event immediately
    if (pathname === "/") {
      window.dispatchEvent(new Event("focus-employer-soc"));
    }
  };

  // Bulletproof Active State Check
  const getIsActive = (itemPath: string) => {
    if (itemPath === "/") return pathname === "/" && activeHash !== "#find-soc-employer";
    if (itemPath === "/#find-soc-employer") return pathname === "/" && activeHash === "#find-soc-employer";
    return pathname === itemPath;
  };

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
          onClick={() => setActiveHash("")}
          className="flex items-center gap-2.5 group rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]"
          title="Interactive Salary Explorer"
        >
          <div className="bg-[var(--foreground)] p-1.5 rounded-lg shadow-[0_2px_10px_rgba(15,23,42,0.2)] group-hover:scale-105 transition-transform duration-300">
            <MapIcon className="w-4 h-4 text-white" aria-hidden="true" />
          </div>
          <span className="text-lg font-bold text-[var(--foreground)] tracking-tight">
            H1B Wage<span className="text-[var(--foreground-muted)] font-medium">Map</span>
          </span>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden md:flex items-center gap-1">
          {navItems.map((item) => {
            const isActive = getIsActive(item.path);
            const Icon = item.icon;

            return (
              <Link
                key={item.path}
                href={item.path}
                onClick={item.path === "/#find-soc-employer" ? markEmployerIntent : undefined}
                onMouseEnter={() => setHoveredPath(item.path)}
                onMouseLeave={() => setHoveredPath(null)}
                className={`relative px-4 py-2 rounded-full text-sm font-medium transition-colors z-10 flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] ${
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
        </div>

        {/* Mobile Actions */}
        <div className="flex items-center gap-3 md:hidden">
          <Link
            href="/#find-soc-employer"
            onClick={() => {
              markEmployerIntent();
              setMobileMenuOpen(false);
            }}
            className="flex items-center gap-1.5 text-xs font-semibold text-white bg-[var(--foreground)] px-4 py-2 rounded-full shadow-md hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--foreground)]"
          >
            <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
            Find SOC by Employer
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-menu"
            className="p-2 text-[var(--foreground-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)] rounded-full transition-colors border border-transparent"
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
                    onClick={() => {
                      if (item.path === "/") setActiveHash("");
                      if (item.path === "/#find-soc-employer") markEmployerIntent();
                      setMobileMenuOpen(false);
                    }}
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
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}