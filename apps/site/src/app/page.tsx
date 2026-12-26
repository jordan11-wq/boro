import { ArrowRight, Check } from 'lucide-react';
import Link from 'next/link';

import { ConnectedGlobe } from '@/components/ConnectedGlobe';
import { FilmSection } from '@/components/FilmSection';
import { PhoneDuo } from '@/components/PhoneDuo';
import { PricingSection } from '@/components/PricingSection';
import { SyncedStepsSection } from '@/components/SyncedStepsSection';
import { TopicsGridSection } from '@/components/TopicsGridSection';
import { TwoAudiencesSection } from '@/components/TwoAudiencesSection';
import { SITE_LINKS } from '@/lib/links';

const HERO_PROOFS = [
  '21 communes du Grand Abidjan couvertes',
  'Prix fixe calculé côté serveur avant validation',
  'Photo au ramassage, photo à la remise & code PIN',
  'Wave, Orange Money, MTN MoMo, Moov & espèces',
] as const;

export default function HomePage() {
  return (
    <div className="nomax-shell">
      {/* =================================================================== */}
      {/* 2. HERO SUR PRESQUE TOUT L'ÉCRAN — GLOBE + DUO DE TÉLÉPHONES + 3D   */}
      {/* =================================================================== */}
      <section
        aria-label="Présentation Nomax"
        className="nomax-panel flex items-center px-5 py-10 sm:px-10 sm:py-12 lg:px-14"
        style={{ minHeight: 'calc(100svh - 96px)' }}
      >
        {/* 3. Globe connecté derrière le hero */}
        <ConnectedGlobe />

        <div className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-10 lg:grid-cols-[1.08fr_0.92fr] lg:gap-8">
          {/* Colonne gauche : titre en 3 temps, paragraphe, 2 boutons rôles, preuves */}
          <div className="max-w-2xl">
            <h1
              className="nomax-hero-enter font-normal uppercase"
              style={{
                fontSize: 'clamp(1.6rem, 3.1vw, 2.75rem)',
                lineHeight: 1.1,
                fontWeight: 400,
                color: 'var(--text)',
              }}
            >
              <span className="block">Les expéditeurs cherchent des livreurs.</span>
              <span className="mt-1.5 block">Les livreurs cherchent des colis.</span>
              <span className="mt-1.5 block font-semibold" style={{ color: 'var(--brand-text)' }}>
                Nomax les relie en temps réel.
              </span>
            </h1>

            <p
              className="nomax-hero-enter-delay-1 mt-5 max-w-xl text-base leading-relaxed sm:text-lg"
              style={{ color: 'var(--text-secondary)' }}
            >
              Livraison de colis à la demande partout à Abidjan — moto, tricycle, voiture, bâchée,
              fourgonnette ou camion. Vous voyez le prix fixe en FCFA avant de confirmer, puis vous
              suivez votre colis jusqu&apos;à la remise.
            </p>

            <div className="nomax-hero-enter-delay-2 mt-7 flex flex-wrap items-center gap-3">
              <a
                href={SITE_LINKS.clientOrderUrl}
                className="nomax-btn inline-flex min-h-[50px] items-center justify-center gap-2 rounded-xl px-6 text-sm font-bold text-white sm:text-base"
                style={{ backgroundColor: 'var(--btn-bg)' }}
              >
                <span>Envoyer un colis</span>
                <ArrowRight className="nomax-arrow h-4 w-4" aria-hidden="true" />
              </a>

              <Link
                href="/devenir-livreur"
                className="nomax-btn inline-flex min-h-[50px] items-center justify-center gap-2 rounded-xl border px-6 text-sm font-bold sm:text-base"
                style={{
                  borderColor: 'var(--border-strong)',
                  backgroundColor: 'var(--surface)',
                  color: 'var(--text)',
                }}
              >
                <span>Devenir livreur</span>
                <ArrowRight className="nomax-arrow h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <ul className="nomax-hero-enter-delay-3 mt-7 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {HERO_PROOFS.map((proof) => (
                <li
                  key={proof}
                  className="flex items-start gap-2 text-xs font-medium sm:text-sm"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <Check
                    className="mt-0.5 h-4 w-4 shrink-0"
                    style={{ color: 'var(--role-a)' }}
                    aria-hidden="true"
                  />
                  <span>{proof}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Colonne droite : duo de téléphones inclinés + 2 colis 3D CSS + légende */}
          <div className="w-full">
            <PhoneDuo />
          </div>
        </div>
      </section>

      {/* 6. Section film toujours sombre */}
      <FilmSection />

      {/* 7. Deux publics */}
      <TwoAudiencesSection />

      {/* 8. Grille de sujets « Que voulez-vous savoir ? » */}
      <TopicsGridSection />

      {/* 9. Étapes synchronisées « Comment ça marche » */}
      <SyncedStepsSection />

      {/* 10. Tarifs + simulateur FCFA */}
      <PricingSection />

      {/* 11. Appel final */}
      <section className="nomax-panel nomax-scroll-reveal px-6 py-12 sm:px-10 sm:py-16">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-normal uppercase tracking-wide sm:text-3xl">
              Expéditeurs et livreurs, <span style={{ color: 'var(--brand-text)' }}>reliés à Abidjan.</span>
            </h2>
            <p className="mt-2.5 text-base" style={{ color: 'var(--text-secondary)' }}>
              Lancez votre première livraison dès maintenant ou inscrivez votre véhicule en quelques minutes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={SITE_LINKS.clientOrderUrl}
              className="nomax-btn inline-flex min-h-[50px] items-center justify-center gap-2 rounded-xl px-6 text-sm font-bold text-white"
              style={{ backgroundColor: 'var(--btn-bg)' }}
            >
              <span>Envoyer un colis</span>
              <ArrowRight className="nomax-arrow h-4 w-4" aria-hidden="true" />
            </a>
            <Link
              href="/devenir-livreur"
              className="nomax-btn inline-flex min-h-[50px] items-center justify-center gap-2 rounded-xl border px-6 text-sm font-bold"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--surface)',
                color: 'var(--text)',
              }}
            >
              <span>Devenir livreur</span>
              <ArrowRight className="nomax-arrow h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
