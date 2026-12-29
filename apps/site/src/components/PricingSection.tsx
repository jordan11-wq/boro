'use client';

import {
  DEFAULT_COMMISSION_RULES,
  DEFAULT_PRICING,
  DEFAULT_VEHICLE_TYPES,
  VEHICLE_META,
  formatFcfa,
  type VehicleType,
} from '@boro/core';
import { ArrowRight, Check } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { PriceEstimator } from '@/components/PriceEstimator';
import { SITE_LINKS } from '@/lib/links';

type PricingRole = 'expediteurs' | 'livreurs';

const SENDER_PLANS: ReadonlyArray<{
  vehicle: VehicleType;
  audience: string;
  recommended?: boolean;
  perks: readonly string[];
}> = [
  {
    vehicle: 'moto',
    audience: 'Plis urgents, documents, colis e-commerce jusqu’à 20 kg.',
    recommended: true,
    perks: [
      '5 km inclus dès le forfait de départ',
      'Calcul exact par la route réelle',
      'Suivi GPS, photo et code PIN inclus',
      'Paiement à la livraison disponible pour vos ventes',
    ],
  },
  {
    vehicle: 'tricycle',
    audience: 'Cartons, stocks de boutique et marchandises jusqu’à 300 kg.',
    perks: [
      '5 km inclus au forfait de base',
      'Adapté aux livraisons multi-arrêts',
      'Photo ramassage & remise obligatoires',
      'Assurance colis disponible dès 200 F',
    ],
  },
  {
    vehicle: 'bachee',
    audience: 'Meubles, électroménager et gros colis jusqu’à 1 500 kg.',
    perks: [
      '5 km inclus au forfait de base',
      'Aide au chargement disponible à 2 000 F par aide',
      'Idéal magasins & livraisons volumineuses',
      'Facturation transparente avant départ',
    ],
  },
];

const DRIVER_PLANS = [
  {
    id: 'commission',
    name: 'Mode Commission',
    priceLabel: '10 % à 15 %',
    priceSub: 'par course, sans surprise',
    audience: 'Idéal si vous effectuez quelques courses par jour sans engagement.',
    recommended: false,
    perks: [
      `Moto, tricycle, voiture : ${DEFAULT_COMMISSION_RULES.moto.value} % max`,
      `Bâchée & fourgonnette : ${DEFAULT_COMMISSION_RULES.bachee.value} % · Camion : ${DEFAULT_COMMISSION_RULES.camion.value} %`,
      '0 % de commission sur frais de priorité, bonus pluie et pourboires',
      'Aucun frais fixe les jours où vous ne roulez pas',
    ],
  },
  {
    id: 'abonnement',
    name: 'Abonnement journalier 0 %',
    priceLabel: formatFcfa(DEFAULT_VEHICLE_TYPES.moto.dailySubscriptionFcfa),
    priceSub: 'par jour en moto · 0 h à 23 h 59',
    audience: 'Idéal dès 6 à 8 courses par jour : gardez 100 % de vos courses.',
    recommended: true,
    perks: [
      '0 % de commission sur toutes vos courses de la journée',
      `Moto ${formatFcfa(DEFAULT_VEHICLE_TYPES.moto.dailySubscriptionFcfa)} · Tricycle/Voiture ${formatFcfa(DEFAULT_VEHICLE_TYPES.tricycle.dailySubscriptionFcfa)}`,
      `Bâchée/Fourgonnette ${formatFcfa(DEFAULT_VEHICLE_TYPES.bachee.dailySubscriptionFcfa)} · Camion ${formatFcfa(DEFAULT_VEHICLE_TYPES.camion.dailySubscriptionFcfa)}`,
      'Comparatif automatique chaque soir dans votre appli Livreur',
    ],
  },
] as const;

/**
 * 10. Tarifs — panneau calme :
 * - Modèle clair en 1 phrase, choix Expéditeurs / Livreurs, 1 seule formule recommandée par rôle
 * - Exclusions explicites + remise longue distance sur 1 ligne + simulateur FCFA réel intégré.
 */
export function PricingSection() {
  const [role, setRole] = useState<PricingRole>('expediteurs');

  return (
    <section id="tarifs" className="nomax-panel nomax-scroll-reveal px-4 py-14 sm:px-8 sm:py-20">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: 'var(--brand-text)' }}>
              Tarification transparente en FCFA
            </p>
            <h2 className="mt-2.5 text-2xl font-normal uppercase tracking-wide sm:text-4xl">
              Payez à la course. Sans abonnement caché.
            </h2>
            <p className="mt-3 text-base" style={{ color: 'var(--text-secondary)' }}>
              Pour les expéditeurs : paiement uniquement à la course avec prix fixe garanti. Pour les
              livreurs : choix chaque jour entre commission de 10 à 15 % ou abonnement journalier 0 %.
            </p>
          </div>

          {/* Sélecteur Expéditeurs / Livreurs */}
          <div
            role="tablist"
            aria-label="Choisir la grille tarifaire"
            className="inline-flex rounded-full border p-1"
            style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--surface-muted)' }}
          >
            <button
              type="button"
              role="tab"
              aria-selected={role === 'expediteurs'}
              onClick={() => setRole('expediteurs')}
              className="nomax-btn min-h-[44px] rounded-full px-5 text-sm font-bold"
              style={{
                backgroundColor: role === 'expediteurs' ? 'var(--role-a)' : 'transparent',
                color: role === 'expediteurs' ? '#FFFFFF' : 'var(--text-secondary)',
              }}
            >
              Expéditeurs
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={role === 'livreurs'}
              onClick={() => setRole('livreurs')}
              className="nomax-btn min-h-[44px] rounded-full px-5 text-sm font-bold"
              style={{
                backgroundColor: role === 'livreurs' ? 'var(--role-b)' : 'transparent',
                color: role === 'livreurs' ? '#FFFFFF' : 'var(--text-secondary)',
              }}
            >
              Livreurs
            </button>
          </div>
        </div>

        {/* Cartes Expéditeurs */}
        {role === 'expediteurs' ? (
          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            {SENDER_PLANS.map((plan) => {
              const pricing = DEFAULT_PRICING[plan.vehicle];
              const meta = VEHICLE_META[plan.vehicle];
              return (
                <div
                  key={plan.vehicle}
                  className="flex flex-col justify-between rounded-[14px] border p-6"
                  style={{
                    borderColor: plan.recommended ? 'var(--brand)' : 'var(--border)',
                    backgroundColor: plan.recommended ? 'var(--surface-tint-b)' : 'var(--surface)',
                  }}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-lg font-bold">{meta.label}</h3>
                      {plan.recommended && (
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase text-white"
                          style={{ backgroundColor: 'var(--brand)' }}
                        >
                          Recommandé
                        </span>
                      )}
                    </div>
                    <div className="mt-4 flex items-baseline gap-2">
                      <span className="font-mono text-3xl font-extrabold" style={{ color: 'var(--text)' }}>
                        {formatFcfa(pricing.baseFcfa)}
                      </span>
                      <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                        dès {pricing.includedKm} km · +{formatFcfa(pricing.perKmFcfa)}/km
                      </span>
                    </div>
                    <p className="mt-3 text-sm" style={{ color: 'var(--text-secondary)' }}>
                      {plan.audience}
                    </p>
                    <ul className="mt-5 space-y-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
                      {plan.perks.map((perk) => (
                        <li key={perk} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--role-a)' }} />
                          <span>{perk}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <a
                    href={SITE_LINKS.clientOrderUrl}
                    className="nomax-btn mt-7 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold text-white"
                    style={{ backgroundColor: plan.recommended ? 'var(--btn-bg)' : 'var(--role-a)' }}
                  >
                    <span>Commander en {meta.label.toLowerCase()}</span>
                    <ArrowRight className="nomax-arrow h-4 w-4" aria-hidden="true" />
                  </a>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2">
            {DRIVER_PLANS.map((plan) => (
              <div
                key={plan.id}
                className="flex flex-col justify-between rounded-[14px] border p-6"
                style={{
                  borderColor: plan.recommended ? 'var(--brand)' : 'var(--border)',
                  backgroundColor: plan.recommended ? 'var(--surface-tint-b)' : 'var(--surface)',
                }}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-bold">{plan.name}</h3>
                    {plan.recommended && (
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase text-white"
                        style={{ backgroundColor: 'var(--brand)' }}
                      >
                        Recommandé
                      </span>
                    )}
                  </div>
                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="font-mono text-3xl font-extrabold">{plan.priceLabel}</span>
                    <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      {plan.priceSub}
                    </span>
                  </div>
                  <p className="mt-3 text-sm" style={{ color: 'var(--text-secondary)' }}>
                    {plan.audience}
                  </p>
                  <ul className="mt-5 space-y-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
                    {plan.perks.map((perk) => (
                      <li key={perk} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--role-b)' }} />
                        <span>{perk}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/devenir-livreur"
                  className="nomax-btn mt-7 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold text-white"
                  style={{ backgroundColor: plan.recommended ? 'var(--btn-bg)' : '#0F172A' }}
                >
                  <span>Ouvrir mon compte livreur</span>
                  <ArrowRight className="nomax-arrow h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            ))}
          </div>
        )}

        {/* Remise longue distance + exclusions explicites */}
        <div
          className="mt-6 flex flex-col gap-2 rounded-[14px] border px-5 py-4 text-xs sm:flex-row sm:items-center sm:justify-between sm:text-sm"
          style={{
            borderColor: 'var(--border)',
            backgroundColor: 'var(--surface-muted)',
            color: 'var(--text-secondary)',
          }}
        >
          <p>
            <strong style={{ color: 'var(--text)' }}>Remise longue distance :</strong> −20 %
            automatiquement sur chaque kilomètre au-delà de 20 km.
          </p>
          <p>
            <strong style={{ color: 'var(--text)' }}>En supplément si besoin :</strong> arrêts
            supplémentaires à 300 F, attente au-delà de 10 min gratuites, course de nuit 22 h à 6 h
            majorée de 20 %, assurance colis.
          </p>
        </div>

        {/* Simulateur interactif FCFA réel (calculé via @boro/core) */}
        <div id="estimer" className="mt-10">
          <PriceEstimator />
        </div>
      </div>
    </section>
  );
}
