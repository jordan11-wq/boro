import { ArrowRight, Check, MapPin, ShieldCheck } from 'lucide-react';
import Link from 'next/link';

import { SITE_LINKS } from '@/lib/links';

const AUDIENCES = [
  {
    id: 'expediteurs',
    roleLabel: 'Pour les expéditeurs & boutiques',
    title: 'Vous avez un colis à livrer aujourd’hui sans perdre une heure au téléphone.',
    accentVar: 'var(--role-a)',
    imageSrc: '/images/story-expediteur.jpg',
    imageAlt: 'Expéditrice remettant un colis à un livreur FastLivrô à Abidjan',
    badgeIcon: ShieldCheck,
    badgeText: 'Prix fixe dès 1 000 FCFA · Photo + Code PIN',
    benefits: [
      'Prix fixe calculé sur la distance réelle avant de valider',
      '6 types de véhicules : moto, tricycle, voiture, bâchée, fourgonnette et camion',
      'Encaissement à la livraison (COD) suivi pour vos ventes WhatsApp & TikTok',
      'Preuve photo au ramassage, photo à la remise et code PIN destinataire',
    ],
    ctaLabel: 'Envoyer un colis',
    ctaHref: SITE_LINKS.clientOrderUrl,
    external: true,
  },
  {
    id: 'livreurs',
    roleLabel: 'Pour les livreurs indépendants',
    title: 'Vous roulez déjà à Abidjan et vous voulez des courses rentables, sans mauvaise surprise.',
    accentVar: 'var(--role-b)',
    imageSrc: '/images/story-route-closeup.jpg',
    imageAlt: 'Livreur partenaire FastLivrô sur sa moto équipée à Abidjan',
    badgeIcon: MapPin,
    badgeText: 'Gain net affiché · Pass jour 0 % dès 1 000 F',
    benefits: [
      'Gain net affiché sur chaque proposition avant d’accepter',
      'Au choix chaque jour : commission plafonnée (10 à 15 %) ou abonnement journalier 0 %',
      '100 % des frais de priorité, bonus pluie et pourboires pour vous',
      'Retrait de votre portefeuille vers Wave, Orange Money, MTN MoMo ou Moov',
    ],
    ctaLabel: 'Devenir livreur',
    ctaHref: '/devenir-livreur',
    external: false,
  },
] as const;

/**
 * 7. Deux publics — panneau calme, 100 % photographies réelles marquées FastLivrô
 * (zéro dessin 3D, zéro fausse boîte téléphone coupée).
 */
export function TwoAudiencesSection() {
  return (
    <section id="publics" className="nomax-panel nomax-scroll-reveal px-4 py-14 sm:px-8 sm:py-20">
      <div className="mx-auto max-w-6xl">
        <div className="max-w-2xl">
          <p
            className="text-xs font-semibold uppercase tracking-[0.2em]"
            style={{ color: 'var(--brand-text)' }}
          >
            Deux publics, une seule plateforme
          </p>
          <h2 className="mt-2.5 text-2xl font-normal uppercase tracking-wide sm:text-4xl">
            Pensé autant pour celui qui envoie que pour celui qui livre.
          </h2>
          <p className="mt-3 text-base" style={{ color: 'var(--text-secondary)' }}>
            Deux applications dédiées qui parlent le même langage sur les 21 communes du Grand
            Abidjan.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2">
          {AUDIENCES.map((item) => {
            const BadgeIcon = item.badgeIcon;
            return (
              <article
                key={item.id}
                className="flex flex-col justify-between overflow-hidden rounded-[14px] border"
                style={{
                  borderColor: 'var(--border)',
                  backgroundColor: 'var(--surface)',
                }}
              >
                {/* Photographie réelle FastLivrô Abidjan (zéro dessin 3D) */}
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0B1220]">
                  <img
                    src={item.imageSrc}
                    alt={item.imageAlt}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover object-center transition-transform duration-500 hover:scale-[1.03]"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1220]/85 via-transparent to-transparent"
                  />
                  <div className="absolute inset-x-4 bottom-3.5 flex items-center gap-2 rounded-xl border border-white/15 bg-[#0B1220]/80 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-md">
                    <BadgeIcon className="h-4 w-4 shrink-0 text-[#FF875C]" aria-hidden="true" />
                    <span className="truncate">{item.badgeText}</span>
                  </div>
                </div>

                {/* Corps de la carte */}
                <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
                  <div>
                    <span
                      className="inline-block rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider text-white"
                      style={{ backgroundColor: item.accentVar }}
                    >
                      {item.roleLabel}
                    </span>
                    <h3
                      className="mt-4 text-xl font-bold leading-snug"
                      style={{ color: 'var(--text)' }}
                    >
                      {item.title}
                    </h3>
                    <ul
                      className="mt-5 space-y-2.5 text-sm"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {item.benefits.map((b) => (
                        <li key={b} className="flex items-start gap-2.5">
                          <Check
                            className="mt-0.5 h-4 w-4 shrink-0"
                            style={{ color: item.accentVar }}
                            aria-hidden="true"
                          />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-7">
                    {item.external ? (
                      <a
                        href={item.ctaHref}
                        className="nomax-btn inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold text-white"
                        style={{ backgroundColor: item.accentVar }}
                      >
                        <span>{item.ctaLabel}</span>
                        <ArrowRight className="nomax-arrow h-4 w-4" aria-hidden="true" />
                      </a>
                    ) : (
                      <Link
                        href={item.ctaHref}
                        className="nomax-btn inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold text-white"
                        style={{ backgroundColor: item.accentVar }}
                      >
                        <span>{item.ctaLabel}</span>
                        <ArrowRight className="nomax-arrow h-4 w-4" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
