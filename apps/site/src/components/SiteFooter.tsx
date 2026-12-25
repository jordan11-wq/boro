import { Logo } from '@boro/ui';
import Link from 'next/link';

import { SITE_LINKS } from '@/lib/links';

export function SiteFooter() {
  return (
    <footer className="border-t border-white/10 bg-[#121726] text-ink-200">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3">
        <div className="space-y-3">
          <Logo size="md" inverted />
          <p className="text-sm text-white/70">
            Plateforme 100 % livraison de colis à la demande en Côte d&apos;Ivoire. Lancement à
            Abidjan (Port-Bouët, Marcory, Koumassi, Treichville, Plateau, Cocody, Yopougon, Abobo).
          </p>
        </div>

        <div className="space-y-2 text-sm">
          <p className="font-bold text-white">Navigation</p>
          <ul className="space-y-1.5 text-white/75">
            <li>
              <Link href="/" className="transition hover:text-brand-400">
                Envoyer un colis
              </Link>
            </li>
            <li>
              <Link href="/#comment-ca-marche" className="transition hover:text-brand-400">
                Comment ça marche
              </Link>
            </li>
            <li>
              <Link href="/#tarifs" className="transition hover:text-brand-400">
                Simulateur &amp; tarifs FCFA
              </Link>
            </li>
            <li>
              <Link href="/devenir-livreur" className="transition hover:text-brand-400">
                Devenir livreur partenaire
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-2 text-sm">
          <p className="font-bold text-white">Applications Nomax</p>
          <ul className="space-y-1.5 text-white/75">
            <li>
              <a href={SITE_LINKS.clientOrderUrl} className="transition hover:text-brand-400">
                Ouvrir Nomax Client (Web)
              </a>
            </li>
            <li>
              <a href={SITE_LINKS.driverAppUrl} className="transition hover:text-brand-400">
                Ouvrir Nomax Livreur
              </a>
            </li>
            <li>
              <a href={SITE_LINKS.adminAppUrl} className="transition hover:text-brand-400">
                Back-office Nomax Admin
              </a>
            </li>
            <li>
              <a
                href={SITE_LINKS.whatsappOrderUrl}
                target="_blank"
                rel="noreferrer"
                className="transition hover:text-brand-400"
              >
                Support &amp; commande WhatsApp
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 px-4 py-5 text-center text-xs text-white/50">
        © {new Date().getFullYear()} Nomax Côte d&apos;Ivoire — 100 % livraison de colis, paiement
        Wave, Orange Money, MTN MoMo, Moov Money et espèces.
      </div>
    </footer>
  );
}
