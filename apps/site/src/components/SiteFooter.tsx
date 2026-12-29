import { Logo } from '@boro/ui';
import Link from 'next/link';

import { SITE_LINKS } from '@/lib/links';

/**
 * 11. Pied de page complet — aucun lien mort, adapté au thème clair/sombre.
 */
export function SiteFooter() {
  return (
    <div className="mx-auto max-w-[1440px] px-[14px] pb-[14px]">
      <footer
        className="nomax-panel px-6 py-12 sm:px-10"
        style={{
          backgroundColor: '#16100D',
          borderColor: 'rgba(255, 236, 224, 0.12)',
          color: '#E6D8CE',
        }}
      >
        <div className="mx-auto grid max-w-6xl gap-8 md:grid-cols-4">
          <div className="space-y-3 md:col-span-2">
            <Logo size="md" inverted />
            <p className="max-w-md text-sm text-[#C5B4A9]">
              FastLivrô est une plateforme 100 % livraison de colis à la demande en Côte d&apos;Ivoire.
              21 communes du Grand Abidjan, prix fixe affiché avant validation et paiement Wave,
              Orange Money, MTN MoMo, Moov Money ou espèces.
            </p>
          </div>

          <div className="space-y-2.5 text-sm">
            <p className="font-bold text-[#FAF4EF]">Découvrir</p>
            <ul className="space-y-2 text-[#C5B4A9]">
              <li>
                <Link href="/#publics" className="transition hover:text-[#FF8659]">
                  Expéditeurs &amp; Livreurs
                </Link>
              </li>
              <li>
                <Link href="/#comment-ca-marche" className="transition hover:text-[#FF8659]">
                  Comment ça marche
                </Link>
              </li>
              <li>
                <Link href="/#tarifs" className="transition hover:text-[#FF8659]">
                  Tarifs &amp; simulateur FCFA
                </Link>
              </li>
              <li>
                <Link href="/#faq" className="transition hover:text-[#FF8659]">
                  Questions fréquentes
                </Link>
              </li>
              <li>
                <Link href="/devenir-livreur" className="transition hover:text-[#FF8659]">
                  Devenir livreur partenaire
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5 text-sm">
            <p className="font-bold text-[#FAF4EF]">Applications &amp; Contact</p>
            <ul className="space-y-2 text-[#C5B4A9]">
              <li>
                <a href={SITE_LINKS.clientOrderUrl} className="transition hover:text-[#FF8659]">
                  Ouvrir FastLivrô Client
                </a>
              </li>
              <li>
                <a href={SITE_LINKS.driverAppUrl} className="transition hover:text-[#FF8659]">
                  Ouvrir FastLivrô Livreur
                </a>
              </li>
              <li>
                <a href={SITE_LINKS.adminAppUrl} className="transition hover:text-[#FF8659]">
                  Back-office Admin
                </a>
              </li>
              <li>
                <a
                  href={SITE_LINKS.whatsappOrderUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="transition hover:text-[#FF8659]"
                >
                  Support WhatsApp (+225)
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mx-auto mt-10 flex max-w-6xl flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-[#9E8C81]">
          <p>© {new Date().getFullYear()} FastLivrô Côte d&apos;Ivoire — 100 % livraison de colis.</p>
          <p>Abidjan, Côte d&apos;Ivoire · Mentions &amp; politique de confidentialité disponibles dans l&apos;application.</p>
        </div>
      </footer>
    </div>
  );
}
