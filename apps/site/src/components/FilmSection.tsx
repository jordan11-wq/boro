'use client';

import { ArrowRight, CheckCircle2, MapPin, Pause, Play, ShieldCheck, Wallet } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

import { SITE_LINKS } from '@/lib/links';

type ShowcaseTab = 'expediteurs' | 'livreurs';

interface StoryMoment {
  step: string;
  badge: string;
  title: string;
  detail: string;
  accent: 'blue' | 'orange' | 'green';
}

const STORIES: Record<
  ShowcaseTab,
  {
    label: string;
    subtitle: string;
    imageSrc: string;
    imageAlt: string;
    headline: string;
    caption: string;
    ctaLabel: string;
    ctaHref: string;
    external: boolean;
    moments: readonly StoryMoment[];
  }
> = {
  expediteurs: {
    label: 'Envoyer un colis',
    subtitle: 'Particuliers & boutiques',
    imageSrc: '/images/story-expediteur.jpg',
    imageAlt: 'Remise d’un colis scellé à un livreur FastLivrô dans une rue de Cocody à Abidjan',
    headline: 'Envoyez un colis à un proche ou à un client en 2 minutes.',
    caption:
      'Vous indiquez le départ et l’arrivée, le prix fixe s’affiche immédiatement, vous suivez le livreur sur la carte et votre proche confirme la réception par code PIN.',
    ctaLabel: 'Envoyer un colis maintenant',
    ctaHref: SITE_LINKS.clientOrderUrl,
    external: true,
    moments: [
      {
        step: '01',
        badge: 'Prix fixe affiché',
        title: 'Cocody Angré → Marcory Zone 4 · 1 350 FCFA',
        detail: 'Calculé sur la route réelle avant validation — zéro négociation.',
        accent: 'blue',
      },
      {
        step: '02',
        badge: 'Suivi GPS en direct',
        title: 'Kouadio B. (Moto) arrive au ramassage dans 4 min',
        detail: 'Partagez le lien de suivi à votre parent ou client sur WhatsApp.',
        accent: 'orange',
      },
      {
        step: '03',
        badge: 'Remise sécurisée',
        title: 'Colis remis en main propre · Photo + Code PIN 4829',
        detail: 'Preuve photo au départ et à l’arrivée archivée dans votre historique.',
        accent: 'green',
      },
    ],
  },
  livreurs: {
    label: 'Livrer avec FastLivrô',
    subtitle: 'Livreurs indépendants',
    imageSrc: '/images/story-livreur.jpg',
    imageAlt: 'Livreur partenaire FastLivrô vérifiant sa prochaine course sur son smartphone à Abidjan',
    headline: 'Voyez votre gain net avant d’accepter et encaissez vite.',
    caption:
      'Activez le mode En ligne quand vous voulez. Choisissez la commission plafonnée ou le pass journalier 0 % commission dès 1 000 F/jour.',
    ctaLabel: 'Devenir livreur partenaire',
    ctaHref: '/devenir-livreur',
    external: false,
    moments: [
      {
        step: '01',
        badge: 'Course à 600 m',
        title: 'Gain net affiché : 1 700 FCFA avant d’accepter',
        detail: 'Distance exacte, commune d’arrivée et véhicule indiqués clairement.',
        accent: 'orange',
      },
      {
        step: '02',
        badge: 'Pass jour 0 %',
        title: 'Gardez 100 % de vos courses dès 1 000 F/jour',
        detail: 'Comparatif automatique chaque soir pour choisir le mode le plus rentable.',
        accent: 'blue',
      },
      {
        step: '03',
        badge: 'Retrait rapide',
        title: 'Portefeuille crédité vers Wave, OM, MTN ou Moov',
        detail: '100 % des frais de priorité, bonus pluie et pourboires vous reviennent.',
        accent: 'green',
      },
    ],
  },
};

const ACCENT_CLASSES: Record<StoryMoment['accent'], string> = {
  blue: 'bg-blue-600 text-white',
  orange: 'bg-[#F05A28] text-white',
  green: 'bg-emerald-600 text-white',
};

/**
 * Section démonstration réaliste (toujours bleu nuit profond) :
 * - Vraies photographies éditoriales d'Abidjan (Expéditeurs & Livreurs)
 * - Scénario interactif en 3 temps avec cartes en direct (lecture / pause / choix d'étape)
 * - Zéro 3D artificielle, zéro marron, conversion directe vers l'appli.
 */
export function FilmSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [activeTab, setActiveTab] = useState<ShowcaseTab>('expediteurs');
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => setInView(Boolean(entries[0]?.isIntersecting)),
      { threshold: 0.1 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || !inView) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      setStepIdx((prev) => (prev + 1) % 3);
    }, 4500);
    return () => window.clearInterval(id);
  }, [playing, inView, activeTab]);

  const story = STORIES[activeTab];
  const currentMoment = story.moments[stepIdx] ?? story.moments[0]!;

  return (
    <section
      ref={sectionRef}
      id="apercu"
      aria-label="FastLivrô en conditions réelles à Abidjan"
      className="nomax-panel nomax-scroll-reveal relative overflow-hidden px-4 py-14 text-white sm:px-8 sm:py-20"
      style={{
        background:
          'radial-gradient(ellipse 75% 55% at 50% 0%, rgba(37, 99, 235, 0.24) 0%, rgba(11, 18, 32, 0.98) 62%, #0B1220 100%)',
        borderColor: 'rgba(148, 163, 184, 0.16)',
      }}
    >
      <div className="relative z-10 mx-auto max-w-6xl">
        <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sky-400">
              FastLivrô en conditions réelles
            </p>
            <h2 className="mt-2.5 text-2xl font-bold tracking-tight text-white sm:text-4xl">
              {story.headline}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              {story.caption}
            </p>
          </div>

          {/* Onglets par public */}
          <div
            role="tablist"
            aria-label="Choisir le point de vue"
            className="inline-flex shrink-0 flex-wrap items-center gap-1.5 rounded-full border border-white/15 bg-white/5 p-1.5 backdrop-blur-sm"
          >
            {(['expediteurs', 'livreurs'] as const).map((tabKey) => {
              const item = STORIES[tabKey];
              const selected = tabKey === activeTab;
              return (
                <button
                  key={tabKey}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    setActiveTab(tabKey);
                    setStepIdx(0);
                  }}
                  className="nomax-btn inline-flex min-h-[44px] items-center rounded-full px-5 text-sm font-semibold"
                  style={{
                    backgroundColor: selected ? '#F05A28' : 'transparent',
                    color: selected ? '#FFFFFF' : 'rgba(226, 232, 240, 0.82)',
                  }}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scène photographique 16:9 réaliste + carte de suivi en direct */}
        <div className="relative mt-9 overflow-hidden rounded-[14px] border border-white/15 bg-[#0F172A]">
          <div className="relative aspect-[16/10] w-full sm:aspect-video">
            <img
              key={story.imageSrc}
              src={story.imageSrc}
              alt={story.imageAlt}
              className="h-full w-full object-cover object-center transition-opacity duration-500"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1220]/90 via-[#0B1220]/25 to-transparent"
            />

            {/* Contrôle lecture / pause discret en haut à droite */}
            <button
              type="button"
              onClick={() => setPlaying((v) => !v)}
              aria-label={playing ? 'Mettre en pause le scénario' : 'Lire le scénario'}
              className="nomax-btn absolute right-3 top-3 inline-flex h-10 items-center gap-1.5 rounded-full border border-white/25 bg-[#0B1220]/75 px-3.5 text-xs font-bold text-white backdrop-blur-md sm:right-5 sm:top-5"
            >
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{playing ? 'En direct' : 'Lecture'}</span>
            </button>

            {/* Carte de statut réaliste en bas de l'image */}
            <div className="absolute inset-x-3 bottom-3 sm:inset-x-6 sm:bottom-6">
              <div
                key={`${activeTab}-${stepIdx}`}
                className="flex flex-col justify-between gap-3 rounded-xl border border-white/15 bg-[#0B1220]/85 p-4 backdrop-blur-md sm:flex-row sm:items-center sm:p-5"
              >
                <div className="flex items-start gap-3.5">
                  <span
                    className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${ACCENT_CLASSES[currentMoment.accent]}`}
                  >
                    {currentMoment.accent === 'green' ? (
                      <CheckCircle2 className="h-5 w-5" />
                    ) : currentMoment.accent === 'blue' ? (
                      <MapPin className="h-5 w-5" />
                    ) : activeTab === 'livreurs' ? (
                      <Wallet className="h-5 w-5" />
                    ) : (
                      <ShieldCheck className="h-5 w-5" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-sky-400">
                        ÉTAPE {currentMoment.step}
                      </span>
                      <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                        {currentMoment.badge}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-bold text-white sm:text-base">
                      {currentMoment.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-300 sm:text-sm">
                      {currentMoment.detail}
                    </p>
                  </div>
                </div>

                {story.external ? (
                  <a
                    href={story.ctaHref}
                    className="nomax-btn inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#F05A28] px-4 text-xs font-bold text-white hover:bg-[#DC4B1C] sm:text-sm"
                  >
                    <span>{story.ctaLabel}</span>
                    <ArrowRight className="nomax-arrow h-4 w-4" aria-hidden="true" />
                  </a>
                ) : (
                  <Link
                    href={story.ctaHref}
                    className="nomax-btn inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#F05A28] px-4 text-xs font-bold text-white hover:bg-[#DC4B1C] sm:text-sm"
                  >
                    <span>{story.ctaLabel}</span>
                    <ArrowRight className="nomax-arrow h-4 w-4" aria-hidden="true" />
                  </Link>
                )}
              </div>
            </div>
          </div>

          {/* 3 boutons d'étapes cliquables sous la photo */}
          <div className="grid grid-cols-1 divide-y divide-white/10 border-t border-white/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {story.moments.map((moment, idx) => {
              const isCurrent = idx === stepIdx;
              return (
                <button
                  key={moment.step}
                  type="button"
                  onClick={() => {
                    setStepIdx(idx);
                    setPlaying(false);
                  }}
                  className="flex items-start gap-3 px-4 py-3.5 text-left transition-colors hover:bg-white/5"
                  style={{
                    backgroundColor: isCurrent ? 'rgba(59, 130, 246, 0.14)' : 'transparent',
                  }}
                >
                  <span
                    className="font-mono text-xs font-bold"
                    style={{ color: isCurrent ? '#FF875C' : '#94A3B8' }}
                  >
                    {moment.step}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white sm:text-sm">{moment.badge}</p>
                    <p className="mt-0.5 truncate text-xs text-slate-400">{moment.title}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
