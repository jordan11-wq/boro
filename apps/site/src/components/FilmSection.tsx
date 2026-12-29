'use client';

import { Pause, Play, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

type FilmTab = 'expediteurs' | 'livreurs';

const TABS: ReadonlyArray<{
  id: FilmTab;
  label: string;
  duration: string;
  headline: string;
  caption: string;
}> = [
  {
    id: 'expediteurs',
    label: 'Expéditeurs',
    duration: '0:24',
    headline: 'Du point de ramassage à la remise sécurisée par code PIN',
    caption:
      'Vous indiquez deux points à Abidjan, le prix fixe apparaît immédiatement, un livreur proche accepte et vous suivez le trajet en direct.',
  },
  {
    id: 'livreurs',
    label: 'Livreurs',
    duration: '0:24',
    headline: 'Des courses proches avec le gain net visible avant d’accepter',
    caption:
      'Choisissez la commission plafonnée ou l’abonnement journalier à 0 %, encaissez sur votre portefeuille et retirez vers Mobile Money.',
  },
];

/**
 * 6. Section film — toujours sombre même en mode clair :
 * - Lueur de marque sur dégradé très foncé, sol en perspective 420 px / 68° / 88 px (5 s)
 * - 2 onglets (un par public avec durée réelle)
 * - Écran 16:9 incliné 24° / 78 % qui se redresse au défilement
 * - Animation SVG interactive où Expéditeur et Livreur se rejoignent autour du logo FastLivrô (sans lecture auto avec son).
 */
export function FilmSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [activeTab, setActiveTab] = useState<FilmTab>('expediteurs');
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0); // 0..1 sur 24s (boucle visuelle 8s accélérée)
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => setInView(Boolean(entries[0]?.isIntersecting)),
      { threshold: 0.05 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || !inView) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      if (document.hidden) {
        last = now;
        raf = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      setProgress((prev) => {
        const next = prev + dt / 8;
        if (next >= 1) {
          setPlaying(false);
          return 1;
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, inView]);

  const currentTab = TABS.find((t) => t.id === activeTab) ?? TABS[0]!;
  const half = Math.min(1, progress * 1.45);
  const met = progress >= 0.68;

  const handleTogglePlay = () => {
    if (progress >= 1) {
      setProgress(0);
      setPlaying(true);
    } else {
      setPlaying((v) => !v);
    }
  };

  return (
    <section
      ref={sectionRef}
      id="apercu"
      aria-label="Présentation animée FastLivrô"
      className={`nomax-panel nomax-scroll-reveal relative overflow-hidden px-4 py-14 text-white sm:px-8 sm:py-20 ${!inView ? 'is-paused-anim' : ''}`}
      style={{
        background:
          'radial-gradient(ellipse 68% 54% at 50% 38%, rgba(240, 90, 40, 0.28) 0%, rgba(28, 17, 13, 0.96) 58%, #130C09 100%)',
        borderColor: 'rgba(255, 224, 206, 0.14)',
      }}
    >
      {/* Sol en perspective qui avance vers nous */}
      <div className="perspective-floor-wrap absolute inset-0" aria-hidden="true">
        <div className="perspective-floor-grid perspective-floor-dark" />
      </div>

      <div className="relative z-10 mx-auto max-w-5xl">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#FF8659]">
            Voir la connexion en action
          </p>
          <h2 className="mt-3 text-2xl font-normal uppercase tracking-wide text-white sm:text-4xl">
            Un trajet. Deux écrans. Zéro incertitude.
          </h2>

          {/* Onglets par public avec durée réelle */}
          <div
            role="tablist"
            aria-label="Choisir un aperçu par public"
            className="mt-6 inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 p-1.5 backdrop-blur-sm"
          >
            {TABS.map((tab) => {
              const selected = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setProgress(0);
                    setPlaying(false);
                  }}
                  className="nomax-btn inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 text-sm font-semibold"
                  style={{
                    backgroundColor: selected ? '#F05A28' : 'transparent',
                    color: selected ? '#FFFFFF' : 'rgba(255, 244, 238, 0.78)',
                  }}
                >
                  <span>{tab.label}</span>
                  <span className="font-mono text-xs opacity-80">{tab.duration}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Écran 16:9 qui se redresse au défilement */}
        <div className="film-screen-stage relative mx-auto mt-10 aspect-video w-full max-w-4xl overflow-hidden rounded-[14px] border border-white/15 bg-[#1B120E] shadow-[0_32px_90px_-24px_rgba(0,0,0,0.8)]">
          {/* Scène SVG interactive : A (Expéditeur) et B (Livreur) se rejoignent autour du logo FastLivrô */}
          <svg
            viewBox="0 0 960 540"
            className="h-full w-full"
            role="img"
            aria-label={`Animation FastLivrô pour ${currentTab.label}`}
          >
            <defs>
              <radialGradient id="nomaxCenterGlow" cx="50%" cy="50%" r="48%">
                <stop offset="0%" stopColor="#F05A28" stopOpacity={met ? '0.45' : '0.18'} />
                <stop offset="100%" stopColor="#F05A28" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Quadrillage discret interne */}
            <rect width="960" height="540" fill="#18100C" />
            <circle cx="480" cy="260" r="240" fill="url(#nomaxCenterGlow)" />

            {/* Piste de trajectoire */}
            <path
              d="M 150 260 Q 315 140 480 260"
              fill="none"
              stroke="rgba(56, 214, 204, 0.22)"
              strokeWidth="3"
              strokeDasharray="6 8"
            />
            <path
              d="M 810 260 Q 645 140 480 260"
              fill="none"
              stroke="rgba(255, 134, 89, 0.22)"
              strokeWidth="3"
              strokeDasharray="6 8"
            />

            {/* Arc actif Rôle A (Teal) vers le centre */}
            <path
              d="M 150 260 Q 315 140 480 260"
              fill="none"
              stroke="#38D6CC"
              strokeWidth="4"
              strokeLinecap="round"
              pathLength={100}
              strokeDasharray="100"
              strokeDashoffset={100 - half * 100}
            />

            {/* Arc actif Rôle B (Orange FastLivrô) vers le centre */}
            <path
              d="M 810 260 Q 645 140 480 260"
              fill="none"
              stroke="#FF8659"
              strokeWidth="4"
              strokeLinecap="round"
              pathLength={100}
              strokeDasharray="100"
              strokeDashoffset={100 - half * 100}
            />

            {/* Nœud Expéditeur (gauche) */}
            <g transform="translate(150, 260)">
              <circle r="34" fill="#122626" stroke="#38D6CC" strokeWidth="2.5" />
              <rect x="-11" y="-11" width="22" height="22" rx="4" fill="#38D6CC" />
              <text
                y="62"
                textAnchor="middle"
                fill="#FAF4EF"
                fontSize="15"
                fontWeight="600"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                {activeTab === 'expediteurs' ? 'Expéditeur · Cocody' : 'Colis prêt · Yopougon'}
              </text>
            </g>

            {/* Nœud Livreur (droite) */}
            <g transform="translate(810, 260)">
              <circle r="34" fill="#2C1A13" stroke="#FF8659" strokeWidth="2.5" />
              <polygon points="-8,-10 12,0 -8,10 -3,0" fill="#FF8659" />
              <text
                y="62"
                textAnchor="middle"
                fill="#FAF4EF"
                fontSize="15"
                fontWeight="600"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                {activeTab === 'expediteurs' ? 'Livreur proche · Moto' : 'Vous · Gain net affiché'}
              </text>
            </g>

            {/* Centre : Logo FastLivrô + onde de rencontre */}
            <g transform="translate(480, 260)">
              {met && (
                <circle
                  r={46 + (progress - 0.68) * 140}
                  fill="none"
                  stroke="#FF8659"
                  strokeWidth="2"
                  opacity={Math.max(0, 1 - (progress - 0.68) * 3)}
                />
              )}
              <circle
                r="46"
                fill={met ? '#F05A28' : '#241813'}
                stroke={met ? '#FFB396' : 'rgba(255,255,255,0.22)'}
                strokeWidth="2.5"
              />
              <text
                y="5"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="13"
                fontWeight="800"
                letterSpacing="0.8"
                fontFamily="JetBrains Mono, monospace"
              >
                FastLivrô
              </text>
            </g>

            {/* Légende bas d'écran */}
            <text
              x="480"
              y="435"
              textAnchor="middle"
              fill="#FAF4EF"
              fontSize="20"
              fontWeight="600"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              {currentTab.headline}
            </text>
            <text
              x="480"
              y="470"
              textAnchor="middle"
              fill="rgba(250, 244, 239, 0.7)"
              fontSize="14"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              {met
                ? 'Mise en relation confirmée · Suivi GPS actif + code PIN 4 chiffres'
                : 'Appuyez sur Lecture pour voir la mise en relation en direct'}
            </text>
          </svg>

          {/* Bouton lecture central (jamais de lecture auto avec son) */}
          {!playing && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/20">
              <button
                type="button"
                onClick={handleTogglePlay}
                aria-label={progress >= 1 ? 'Rejouer la démonstration' : 'Lancer la démonstration'}
                className="nomax-btn flex h-20 w-20 items-center justify-center rounded-full border border-white/30 bg-[#F05A28] text-white shadow-[0_18px_40px_rgba(240,90,40,0.5)] hover:bg-[#ff6d3d]"
              >
                {progress >= 1 ? (
                  <RotateCcw className="h-8 w-8" />
                ) : (
                  <Play className="ml-1 h-8 w-8 fill-current" />
                )}
              </button>
            </div>
          )}

          {/* Barre de contrôle discrète en bas quand actif */}
          {playing && (
            <button
              type="button"
              onClick={handleTogglePlay}
              aria-label="Mettre en pause la démonstration"
              className="nomax-btn absolute bottom-4 right-4 inline-flex h-11 items-center gap-2 rounded-full border border-white/25 bg-black/60 px-4 text-xs font-bold text-white backdrop-blur-md"
            >
              <Pause className="h-4 w-4" />
              Pause
            </button>
          )}

          {/* Barre de progression 3 px */}
          <div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/10">
            <div
              className="h-full origin-left bg-[#F05A28]"
              style={{ transform: `scaleX(${progress})` }}
            />
          </div>
        </div>

        <p className="mx-auto mt-6 max-w-2xl text-center text-sm text-white/75">
          {currentTab.caption}
        </p>
      </div>
    </section>
  );
}
