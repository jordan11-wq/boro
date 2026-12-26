'use client';

import { Logo } from '@boro/ui';
import { ArrowRight, Menu, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import { ThemeToggle } from '@/components/ThemeToggle';
import { SITE_LINKS } from '@/lib/links';

const NAV_ITEMS = [
  { label: 'Publics', href: '/#publics' },
  { label: 'Questions', href: '/#sujets' },
  { label: 'Comment ça marche', href: '/#comment-ca-marche' },
  { label: 'Tarifs', href: '/#tarifs' },
  { label: 'Devenir livreur', href: '/devenir-livreur' },
] as const;

/**
 * 1. En-tête collant, fond 88 %, flou 14 px, barre de lecture 2 px,
 * ombre légère après 140 px de défilement, interrupteur thème clair/sombre.
 */
export function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 140);
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className="sticky top-0 z-50 border-b transition-shadow duration-300"
      style={{
        backgroundColor: 'var(--header-bg)',
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
        borderColor: 'var(--border)',
        boxShadow: scrolled ? '0 10px 28px -18px rgba(20, 12, 8, 0.35)' : 'none',
      }}
    >
      {/* Barre de lecture 2 px en haut de la page */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] origin-left"
        style={{
          backgroundColor: 'var(--brand)',
          transform: `scaleX(${progress})`,
          transition: 'transform 80ms linear',
        }}
      />

      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center gap-2 focus-visible:outline-none"
        >
          <Logo size="md" />
        </Link>

        <nav aria-label="Navigation principale" className="hidden items-center gap-6 lg:flex">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="inline-flex min-h-[44px] items-center text-sm font-medium transition-colors hover:opacity-100"
              style={{ color: 'var(--text-secondary)' }}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <ThemeToggle />

          <a
            href={SITE_LINKS.clientSignupUrl}
            className="nomax-btn hidden min-h-[44px] items-center rounded-xl border px-3.5 text-sm font-semibold sm:inline-flex"
            style={{
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--surface)',
              color: 'var(--text)',
            }}
          >
            Se connecter
          </a>

          <a
            href={SITE_LINKS.clientOrderUrl}
            className="nomax-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-sm font-bold text-white"
            style={{ backgroundColor: 'var(--btn-bg)' }}
          >
            <span>Envoyer un colis</span>
            <ArrowRight className="nomax-arrow h-4 w-4" aria-hidden="true" />
          </a>

          <button
            type="button"
            aria-label={mobileOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border lg:hidden"
            style={{
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--surface)',
              color: 'var(--text)',
            }}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          className="border-t px-4 py-4 lg:hidden"
          style={{
            borderColor: 'var(--border)',
            backgroundColor: 'var(--surface)',
          }}
        >
          <nav aria-label="Menu mobile" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="flex min-h-[44px] items-center rounded-xl px-3.5 text-sm font-semibold"
                style={{ color: 'var(--text)' }}
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-2 border-t pt-3" style={{ borderColor: 'var(--border)' }}>
              <a
                href={SITE_LINKS.clientSignupUrl}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border px-3 text-xs font-bold"
                style={{ borderColor: 'var(--border-strong)', color: 'var(--text)' }}
              >
                Se connecter
              </a>
              <a
                href={SITE_LINKS.driverAppUrl}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl px-3 text-xs font-bold text-white"
                style={{ backgroundColor: 'var(--role-b)' }}
              >
                App Livreur
              </a>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
