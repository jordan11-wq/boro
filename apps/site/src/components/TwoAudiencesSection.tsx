import { ArrowRight, Check, MapPin, Package, ShieldCheck, Wallet } from 'lucide-react';
import Link from 'next/link';

import { SITE_LINKS } from '@/lib/links';

const AUDIENCES = [
  {
    id: 'expediteurs',
    roleLabel: 'Pour les expéditeurs & boutiques',
    title: 'Vous avez un colis à livrer aujourd’hui sans perdre une heure au téléphone.',
    accentVar: 'var(--role-a)',
    tintVar: 'var(--surface-tint-a)',
    benefits: [
      'Prix fixe calculé sur la distance réelle avant de valider',
      '6 types de véhicules : moto, tricycle, voiture, bâchée, fourgonnette et camion',
      'Encaissement à la livraison (COD) suivi pour vos ventes WhatsApp & TikTok',
      'Preuve photo au ramassage, photo à la remise et code PIN destinataire',
    ],
    ctaLabel: 'Envoyer un colis',
    ctaHref: SITE_LINKS.clientOrderUrl,
    external: true,
    phoneHeader: 'Suivi colis · En route',
    phoneMetricLabel: 'Arrivée estimée',
    phoneMetricValue: '14 min · PIN 4829',
    phoneSubline: 'Cocody Angré → Plateau',
  },
  {
    id: 'livreurs',
    roleLabel: 'Pour les livreurs indépendants',
    title: 'Vous roulez déjà à Abidjan et vous voulez des courses rentables, sans mauvaise surprise.',
    accentVar: 'var(--role-b)',
    tintVar: 'var(--surface-tint-b)',
    benefits: [
      'Gain net affiché sur chaque proposition avant d’accepter',
      'Au choix chaque jour : commission plafonnée (10–15 %) ou abonnement journalier 0 %',
      '100 % des frais de priorité, bonus pluie et pourboires pour vous',
      'Retrait de votre portefeuille vers Wave, Orange Money, MTN MoMo ou Moov',
    ],
    ctaLabel: 'Devenir livreur',
    ctaHref: '/devenir-livreur',
    external: false,
    phoneHeader: 'Course proche · Moto',
    phoneMetricLabel: 'Votre gain net',
    phoneMetricValue: '1 700 FCFA',
    phoneSubline: 'Ramassage à 600 m · Yopougon',
  },
] as const;

/**
 * 7. Deux publics — panneau calme, sans décor animé :
 * deux cartes de même hauteur, téléphone coupé par le bas sur fond teinté,
 * situation de départ, 4 bénéfices concrets, bouton. 1 colonne sous 640 px.
 */
export function TwoAudiencesSection() {
  return (
    <section id="publics" className="nomax-panel nomax-scroll-reveal px-4 py-14 sm:px-8 sm:py-20">
      <div className="mx-auto max-w-6xl">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: 'var(--brand-text)' }}>
            Deux publics, une seule plateforme
          </p>
          <h2 className="mt-2.5 text-2xl font-normal uppercase tracking-wide sm:text-4xl">
            Pensé autant pour celui qui envoie que pour celui qui livre.
          </h2>
          <p className="mt-3 text-base" style={{ color: 'var(--text-secondary)' }}>
            Deux applications dédiées qui parlent le même langage sur les 21 communes du Grand Abidjan.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2">
          {AUDIENCES.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between overflow-hidden rounded-[14px] border"
              style={{
                borderColor: 'var(--border)',
                backgroundColor: 'var(--surface)',
              }}
            >
              {/* Zone visuelle supérieure : téléphone coupé par le bas sur fond teinté */}
              <div
                className="relative flex h-56 items-end justify-center overflow-hidden px-6 pt-8"
                style={{ backgroundColor: item.tintVar }}
              >
                <div className="w-60 translate-y-4 rounded-t-[28px] border-x-[6px] border-t-[6px] border-[#1b1512] bg-[var(--surface)] p-4 shadow-xl">
                  <div className="mx-auto mb-3 h-1.5 w-14 rounded-full bg-[#1b1512]/25" />
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span style={{ color: item.accentVar }}>{item.phoneHeader}</span>
                    {item.id === 'expediteurs' ? (
                      <Package className="h-3.5 w-3.5" style={{ color: item.accentVar }} />
                    ) : (
                      <Wallet className="h-3.5 w-3.5" style={{ color: item.accentVar }} />
                    )}
                  </div>
                  <p className="mt-2 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                    {item.phoneMetricLabel}
                  </p>
                  <p className="mt-0.5 font-mono text-base font-extrabold" style={{ color: 'var(--text)' }}>
                    {item.phoneMetricValue}
                  </p>
                  <div
                    className="mt-2.5 flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold"
                    style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--text-secondary)' }}
                  >
                    {item.id === 'expediteurs' ? (
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0" style={{ color: item.accentVar }} />
                    ) : (
                      <MapPin className="h-3.5 w-3.5 shrink-0" style={{ color: item.accentVar }} />
                    )}
                    <span className="truncate">{item.phoneSubline}</span>
                  </div>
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
                  <h3 className="mt-4 text-xl font-bold leading-snug" style={{ color: 'var(--text)' }}>
                    {item.title}
                  </h3>
                  <ul className="mt-5 space-y-2.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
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
          ))}
        </div>
      </div>
    </section>
  );
}
