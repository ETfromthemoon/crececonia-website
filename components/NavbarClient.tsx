"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { usePathname } from "next/navigation";

const NAV_LINKS = [
  { label: "Aprender", href: "/aprender" },
  { label: "Blog", href: "/blog" },
  { label: "Mentoría", href: "/mentoria" },
  { label: "Implementación", href: "/implementacion" },
  { label: "Marketplace", href: "/ebooks/mercado" },
] as const;

function isCurrentLink(pathname: string, href: (typeof NAV_LINKS)[number]["href"]) {
  if (href === "/ebooks/mercado") return /^\/ebooks?(\/|$)/.test(pathname);
  if (href === "/blog") return pathname === href || pathname.startsWith("/blog/");
  return pathname === href;
}

export default function NavbarClient({ showMarketplace }: { showMarketplace: boolean }) {
  const pathname = usePathname();
  const links = NAV_LINKS.filter((link) => showMarketplace || link.href !== "/ebooks/mercado");
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [mobileMenuOpen]);

  return (
    <header className="corporate-nav" data-scrolled={scrolled}>
      <div className="site-container nav-inner">
        <a href="/" className="brand-mark" aria-label="CrececonIA, inicio">
          Crece<span>con</span>IA
        </a>
        <nav className="desktop-nav" aria-label="Navegación principal">
          {links.map((link) => {
            const isCurrent = isCurrentLink(pathname, link.href);
            return <a key={link.href} href={link.href} aria-current={isCurrent ? "page" : undefined}>{link.label}</a>;
          })}
        </nav>
        <div className="nav-actions">
          <a href="/ia" className="nav-cta" aria-current={pathname === "/ia" ? "page" : undefined}>Elegir mi ruta</a>
          <button
            className="menu-toggle"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
          >
            <span /><span /><span />
          </button>
        </div>
      </div>
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.nav
            id="mobile-navigation"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mobile-nav"
            aria-label="Navegación móvil"
          >
            {links.map((link) => {
              const isCurrent = isCurrentLink(pathname, link.href);
              return <a key={link.href} href={link.href} onClick={() => setMobileMenuOpen(false)} aria-current={isCurrent ? "page" : undefined}>{link.label}</a>;
            })}
            <a href="/ia" className="mobile-route-cta" onClick={() => setMobileMenuOpen(false)} aria-current={pathname === "/ia" ? "page" : undefined}>Elegir mi ruta →</a>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
