'use client';

import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

import { SITE_LINKS } from '@/lib/links';

type ShowcaseTab = 'expediteurs' | 'livreurs';

interface FilmScene {
  step: string;
  badge: string;
  title: string;
  detail: string;
  imageSrc: string;
  imageAlt: string;
  accent: 'blue' | 'orange' | 'green';
  // Mouvement caméra continu (Ken Burns fluide, 0 % 3D)
  startScale: number;
  endScale: number;
  startX: number;
  endX: number;
  startY: number;
  endY: number;
}

const SCENE_DURATION = 6; // 6 s par scène × 3 scènes = film 18 s
const TOTAL_DURATION = SCENE_DURATION * 3;

const STORIES: Record<
  ShowcaseTab,
  {
    label: string;
    headline: string;
    caption: string;
    routeStart: string;
    routeMid: string;
    routeEnd: string;
    ctaLabel: string;
    ctaHref: string;
    external: boolean;
    scenes: readonly FilmScene[];
  }
> = {
  expediteurs: {
    label: 'Envoyer un colis',
    headline: 'Envoyez un colis à un proche ou un client en 2 minutes.',
    caption:
      'Vous choisissez le départ et l’arrivée à Abidjan, le prix fixe s’affiche avant validation, puis vous suivez votre livreur FastLivrô en direct jusqu’à la remise.',
    routeStart: 'Cocody Angré',
    routeMid: 'Boulevard Latrille',
    routeEnd: 'Plateau Centre',
    ctaLabel: 'Envoyer un colis',
    ctaHref: SITE_LINKS.clientOrderUrl,
    external: true,
    scenes: [
      {
        step: '01',
        badge: 'Ramassage en 4 min',
        title: 'Votre livreur FastLivrô récupère le colis devant chez vous',
        detail: 'Prix fixe affiché avant validation (1 100 FCFA) et photo de prise en charge.',
        imageSrc: '/images/story-expediteur.jpg',
        imageAlt: 'Client remettant un colis à un livreur FastLivrô à Cocody, Abidjan',
        accent: 'blue',
        startScale: 1.0,
        endScale: 1.11,
        startX: 0,
        endX: -2.2,
        startY: 0,
        endY: -1.0,
      },
      {
        step: '02',
        badge: 'Suivi GPS en direct',
        title: 'Suivez la moto FastLivrô en temps réel sur la carte d’Abidjan',
        detail: 'Partagez le lien de suivi par WhatsApp à votre proche ou à votre client.',
        imageSrc: '/images/story-livreur.jpg',
        imageAlt: 'Livreur FastLivrô en circulation vers le Plateau à Abidjan',
        accent: 'orange',
        startScale: 1.02,
        endScale: 1.13,
        startX: -1.8,
        endX: 1.8,
        startY: 0,
        endY: -1.2,
      },
      {
        step: '03',
        badge: 'Remise sécurisée',
        title: 'Colis remis en main propre avec photo et code PIN 4829',
        detail: 'Confirmation immédiate dans votre appli et preuve archivée dans votre historique.',
        imageSrc: '/images/story-handoff-closeup.jpg',
        imageAlt: 'Remise de colis validée avec un livreur FastLivrô à Abidjan',
        accent: 'green',
        startScale: 1.0,
        endScale: 1.1,
        startX: 1.2,
        endX: -1.2,
        startY: -0.6,
        endY: 0.6,
      },
    ],
  },
  livreurs: {
    label: 'Livrer avec FastLivrô',
    headline: 'Voyez votre gain net avant d’accepter et encaissez vite.',
    caption:
      'Activez le mode En ligne selon vos horaires. Choisissez chaque jour entre la commission plafonnée ou le pass journalier 0 % commission dès 1 000 F.',
    routeStart: 'Ramassage 400 m',
    routeMid: 'Livraison express',
    routeEnd: 'Portefeuille crédité',
    ctaLabel: 'Devenir livreur',
    ctaHref: '/devenir-livreur',
    external: false,
    scenes: [
      {
        step: '01',
        badge: 'Gain net transparent',
        title: 'Gain net affiché (1 700 FCFA) avant même d’accepter la course',
        detail: 'Distance routière réelle, commune d’arrivée et type de véhicule visibles aussitôt.',
        imageSrc: '/images/story-route-closeup.jpg',
        imageAlt: 'Livreur FastLivrô consultant son itinéraire GPS sur sa moto à Abidjan',
        accent: 'orange',
        startScale: 1.0,
        endScale: 1.11,
        startX: -1.4,
        endX: 1.4,
        startY: 0,
        endY: -0.8,
      },
      {
        step: '02',
        badge: 'Pass jour 0 %',
        title: 'Gardez 100 % de vos courses dès 1 000 F/jour en moto',
        detail: '100 % des frais de priorité, bonus pluie et pourboires vous reviennent intégralement.',
        imageSrc: '/images/story-livreur.jpg',
        imageAlt: 'Livreur partenaire FastLivrô sur un boulevard d’Abidjan',
        accent: 'blue',
        startScale: 1.03,
        endScale: 1.14,
        startX: 1.6,
        endX: -1.6,
        startY: -0.8,
        endY: 0.5,
      },
      {
        step: '03',
        badge: 'Retrait rapide',
        title: 'Retirez vos gains sur Wave, Orange Money, MTN ou Moov',
        detail: 'Suivi clair de votre portefeuille et bilan comparatif chaque soir dans l’appli.',
        imageSrc: '/images/story-expediteur.jpg',
        imageAlt: 'Remise de colis par un livreur partenaire FastLivrô à Abidjan',
        accent: 'green',
        startScale: 1.0,
        endScale: 1.1,
        startX: -1.2,
        endX: 1.2,
        startY: 0.5,
        endY: -0.8,
      },
    ],
  },
};

const ACCENT_CLASSES: Record<FilmScene['accent'], string> = {
  blue: 'bg-blue-600 text-white',
  orange: 'bg-[#F05A28] text-white',
  green: 'bg-emerald-600 text-white',
};

function formatTimecode(sec: number): string {
  const s = Math.max(0, Math.min(TOTAL_DURATION, Math.floor(sec)));
  return `0:${String(s).padStart(2, '0')}`;
}

/**
 * Lecteur vidéo animé 60 fps en conditions réelles à Abidjan (toujours bleu nuit) :
 * - Mouvement continu Ken Burns (zoom + travelling fluide piloté par le temps exact)
 * - Fondu enchaîné cinéma entre 3 scènes réelles marquées FastLivrô (18 secondes)
 * - Barre de lecture cliquable, Play/Pause réel, Replay, timecode en direct & suivi trajet Abidjan.
 */
export function FilmSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [activeTab, setActiveTab] = useState<ShowcaseTab>('expediteurs');
  const [playing, setPlaying] = useState(true);
  const [inView, setInView] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => setInView(Boolean(entries[0]?.isIntersecting)),
      { threshold: 0.12 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || !inView) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    let rafId = 0;
    let lastTs = 0;

    const tick = (ts: number) => {
      if (document.hidden) {
        lastTs = 0;
      } else {
        const dt = lastTs ? Math.min(0.1, (ts - lastTs) / 1000) : 0;
        lastTs = ts;
        if (dt > 0) {
          setCurrentTime((prev) => {
            const next = prev + dt;
            return next >= TOTAL_DURATION ? next - TOTAL_DURATION : next;
          });
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [playing, inView, activeTab]);

  const story = STORIES[activeTab];
  const sceneIdx = Math.min(story.scenes.length - 1, Math.floor(currentTime / SCENE_DURATION));
  const sceneLocalTime = currentTime - sceneIdx * SCENE_DURATION;
  const sceneProgress = Math.max(0, Math.min(1, sceneLocalTime / SCENE_DURATION));
  const globalProgress = Math.max(0, Math.min(1, currentTime / TOTAL_DURATION));
  const currentScene = story.scenes[sceneIdx] ?? story.scenes[0]!;

  const handleSeek = (event: React.MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / Math.max(1, rect.width)));
    setCurrentTime(ratio * TOTAL_DURATION);
  };

  return (
    <section
      ref={sectionRef}
      id="apercu"
      aria-label="Film de démonstration FastLivrô à Abidjan"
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
              FastLivrô en action à Abidjan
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
            aria-label="Choisir le film de démonstration"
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
                    setCurrentTime(0);
                    setPlaying(true);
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

        {/* Lecteur film 16:9 animé en continu (mouvement caméra + fondu enchaîné + HUD live) */}
        <div className="relative mt-9 overflow-hidden rounded-[14px] border border-white/15 bg-[#070C17]">
          <div className="relative aspect-[16/10] w-full overflow-hidden sm:aspect-video">
            {/* Toutes les scènes empilées pour un fondu enchaîné fluide sans flash noir */}
            {story.scenes.map((scene, idx) => {
              const isCurrent = idx === sceneIdx;
              const localP = isCurrent ? sceneProgress : idx < sceneIdx ? 1 : 0;
              const scale = scene.startScale + (scene.endScale - scene.startScale) * localP;
              const tx = scene.startX + (scene.endX - scene.startX) * localP;
              const ty = scene.startY + (scene.endY - scene.startY) * localP;

              return (
                <img
                  key={`${activeTab}-${scene.step}`}
                  src={scene.imageSrc}
                  alt={scene.imageAlt}
                  aria-hidden={!isCurrent}
                  className="absolute inset-0 h-full w-full object-cover object-center will-change-transform"
                  style={{
                    opacity: isCurrent ? 1 : 0,
                    transition: 'opacity 700ms cubic-bezier(0.22, 1, 0.36, 1)',
                    transform: `translate3d(${tx}%, ${ty}%, 0) scale(${scale})`,
                  }}
                />
              );
            })}

            {/* Dégradé cinéma haut/bas pour la lisibilité parfaite */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070C17]/95 via-[#070C17]/20 to-[#070C17]/40"
            />

            {/* Badge statut vidéo en haut à gauche */}
            <div className="absolute left-3 top-3 flex items-center gap-2 rounded-full border border-white/20 bg-[#0B1220]/75 px-3 py-1.5 text-[11px] font-bold tracking-wide text-white backdrop-blur-md sm:left-5 sm:top-5">
              <span
                className={`h-2 w-2 rounded-full ${
                  playing ? 'animate-pulse bg-emerald-400' : 'bg-slate-400'
                }`}
              />
              <span>{playing ? 'EN LECTURE · ABIDJAN' : 'EN PAUSE'}</span>
            </div>

            {/* Piste de suivi de course animée en haut à droite */}
            <div className="hidden items-center gap-2.5 rounded-full border border-white/20 bg-[#0B1220]/75 px-3.5 py-1.5 text-[11px] font-semibold text-slate-200 backdrop-blur-md sm:absolute sm:right-5 sm:top-5 sm:flex">
              <span>{story.routeStart}</span>
              <div className="relative h-1.5 w-24 overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full rounded-full bg-[#F05A28]"
                  style={{ width: `${Math.round(globalProgress * 100)}%` }}
                />
              </div>
              <span className="font-bold text-white">{story.routeEnd}</span>
            </div>

            {/* Zone inférieure : légende de scène + barre de contrôle vidéo réelle */}
            <div className="absolute inset-x-3 bottom-3 space-y-2.5 sm:inset-x-6 sm:bottom-5">
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-white/15 bg-[#0B1220]/82 p-3.5 backdrop-blur-md sm:flex-row sm:items-center sm:p-4">
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${ACCENT_CLASSES[currentScene.accent]}`}
                  >
                    {currentScene.accent === 'green' ? (
                      <CheckCircle2 className="h-5 w-5" />
                    ) : currentScene.accent === 'blue' ? (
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
                        SCÈNE {currentScene.step}
                      </span>
                      <span className="rounded-full bg-white/12 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                        {currentScene.badge}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-bold text-white sm:text-base">
                      {currentScene.title}
                    </p>
                    <p className="mt-0.5 hidden text-xs text-slate-300 sm:block sm:text-sm">
                      {currentScene.detail}
                    </p>
                  </div>
                </div>

                {story.external ? (
                  <a
                    href={story.ctaHref}
                    className="nomax-btn inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#F05A28] px-4 text-xs font-bold text-white hover:bg-[#DC4B1C] sm:text-sm"
                  >
                    <span>{story.ctaLabel}</span>
                    <ArrowRight className="nomax-arrow h-4 w-4" aria-hidden="true" />
                  </a>
                ) : (
                  <Link
                    href={story.ctaHref}
                    className="nomax-btn inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#F05A28] px-4 text-xs font-bold text-white hover:bg-[#DC4B1C] sm:text-sm"
                  >
                    <span>{story.ctaLabel}</span>
                    <ArrowRight className="nomax-arrow h-4 w-4" aria-hidden="true" />
                  </Link>
                )}
              </div>

              {/* Barre de contrôle lecteur vidéo (Play/Pause, Replay, Timeline cliquable, Timecode) */}
              <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-[#070C17]/88 px-3 py-2 backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => setPlaying((v) => !v)}
                  aria-label={playing ? 'Mettre en pause la vidéo' : 'Lire la vidéo'}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F05A28] text-white transition hover:bg-[#FF7040]"
                >
                  {playing ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCurrentTime(0);
                    setPlaying(true);
                  }}
                  aria-label="Rejouer depuis le début"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-300 transition hover:bg-white/10 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={handleSeek}
                  aria-label="Avancer ou reculer dans la démonstration"
                  className="group relative flex h-6 flex-1 items-center"
                >
                  <span className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                    <span
                      className="absolute inset-y-0 left-0 rounded-full bg-[#F05A28]"
                      style={{ width: `${globalProgress * 100}%` }}
                    />
                  </span>
                  <span
                    aria-hidden="true"
                    className="absolute h-3 w-3 -translate-x-1/2 rounded-full border-2 border-white bg-[#F05A28]"
                    style={{ left: `${globalProgress * 100}%` }}
                  />
                </button>

                <span className="shrink-0 font-mono text-[11px] font-bold tabular-nums text-slate-200">
                  {formatTimecode(currentTime)} / {formatTimecode(TOTAL_DURATION)}
                </span>
              </div>
            </div>
          </div>

          {/* 3 chapitres cliquables sous le lecteur */}
          <div className="grid grid-cols-1 divide-y divide-white/10 border-t border-white/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {story.scenes.map((scene, idx) => {
              const isCurrent = idx === sceneIdx;
              return (
                <button
                  key={scene.step}
                  type="button"
                  onClick={() => {
                    setCurrentTime(idx * SCENE_DURATION + 0.05);
                    setPlaying(true);
                  }}
                  className="flex items-start gap-3 px-4 py-3.5 text-left transition-colors hover:bg-white/5"
                  style={{
                    backgroundColor: isCurrent ? 'rgba(59, 130, 246, 0.16)' : 'transparent',
                  }}
                >
                  <span
                    className="font-mono text-xs font-bold"
                    style={{ color: isCurrent ? '#FF875C' : '#94A3B8' }}
                  >
                    {scene.step}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white sm:text-sm">{scene.badge}</p>
                    <p className="mt-0.5 truncate text-xs text-slate-400">{scene.title}</p>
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
