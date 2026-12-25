'use client';

import { Logo, MotoIcon } from '@boro/ui';
import { ArrowRight, Menu, X } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { SITE_LINKS } from '@/lib/links';

const NAV_ITEMS = [
  { label: 'Comment ça marche', href: '/#comment-ca-marche' },
  { label: 'Tarifs & véhicules', href: '/#tarifs' },
  { label: 'Vendeurs en ligne', href: '/#vendeurs' },
  { label: 'Questions', href: '/#faq' },
] as const;

export function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-ink-200/80 bg-[#FAF8F5]/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 transition-transform hover:scale-[1.02] focus:outline-none"
        >
          <Logo size="md" />
        </Link>

        <nav aria-label="Navigation principale" className="hidden items-center gap-6 lg:flex">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="nomax-nav-underline text-sm font-semibold text-ink-700 transition hover:text-brand-600"
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/devenir-livreur"
            className="nomax-nav-underline inline-flex items-center gap-1.5 text-sm font-semibold text-ink-700 transition hover:text-brand-600"
          >
            <MotoIcon className="h-4 w-4 text-brand-600" />
            Devenir livreur
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <a
            href={SITE_LINKS.clientSignupUrl}
            className="hidden rounded-xl border border-ink-200 bg-white px-3.5 py-2.5 text-sm font-bold text-ink-900 transition hover:border-brand-400 hover:text-brand-600 sm:inline-flex"
          >
            Se connecter
          </a>
          <a
            href={SITE_LINKS.clientOrderUrl}
            className="nomax-btn-magnetic inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-extrabold text-white shadow-warm hover:bg-brand-600"
          >
            Commander
            <ArrowRight className="h-4 w-4" />
          </a>
          <button
            type="button"
            aria-label={mobileOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            onClick={() => setMobileOpen((v) => !v)}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-ink-200 bg-white text-ink-900 lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-ink-200/80 bg-white px-4 py-4 shadow-elevated lg:hidden">
          <nav className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3.5 py-2.5 text-sm font-semibold text-ink-800 hover:bg-[#FAF8F5] hover:text-brand-600"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/devenir-livreur"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-bold text-brand-600 hover:bg-brand-50"
            >
              <MotoIcon className="h-4 w-4" />
              Devenir livreur partenaire
            </Link>
            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-ink-100 pt-3">
              <a
                href={SITE_LINKS.clientOrderUrl}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-brand-500 px-3 py-2 text-xs font-extrabold text-white"
              >
                Nomax Client
              </a>
              <a
                href={SITE_LINKS.driverAppUrl}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-ink-950 px-3 py-2 text-xs font-extrabold text-white"
              >
                Nomax Livreur
              </a>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
