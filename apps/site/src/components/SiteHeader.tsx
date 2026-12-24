import { Logo, MotoIcon } from '@boro/ui';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';

import { SITE_LINKS } from '@/lib/links';

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-ink-200/80 bg-[#FAF8F5]/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <Link href="/" className="flex items-center gap-2 focus:outline-none">
          <Logo size="md" />
        </Link>

        <nav aria-label="Navigation principale" className="hidden items-center gap-6 md:flex">
          <Link
            href="/#tarifs"
            className="text-sm font-semibold text-ink-700 transition hover:text-brand-600"
          >
            Tarifs & véhicules
          </Link>
          <Link
            href="/#vendeurs"
            className="text-sm font-semibold text-ink-700 transition hover:text-brand-600"
          >
            Vendeurs en ligne
          </Link>
          <Link
            href="/devenir-livreur"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-700 transition hover:text-brand-600"
          >
            <MotoIcon className="h-4 w-4 text-brand-600" />
            Devenir livreur
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/devenir-livreur"
            className="rounded-xl border border-ink-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-ink-900 transition hover:border-brand-500 hover:text-brand-600 md:hidden"
          >
            Livreur
          </Link>
          <a
            href={SITE_LINKS.clientAppUrl}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-bold text-white shadow-warm transition hover:bg-brand-600"
          >
            Commander
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </div>
    </header>
  );
}
