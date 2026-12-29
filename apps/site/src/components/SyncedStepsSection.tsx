'use client';

import { computeQuote, formatFcfa } from '@boro/core';
import { RealisticPhoneFrame } from '@boro/ui';
import { CheckCircle2, MapPin, Navigation, ShieldCheck, Signal, Wifi } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

interface StepItem {
  id: number;
  number: string;
  title: string;
  description: string;
}

const STEPS: readonly StepItem[] = [
  {
    id: 0,
    number: '01',
    title: 'Décrivez le trajet et le colis',
    description:
      'Indiquez les points de ramassage et de livraison dans l’une des 21 communes du Grand Abidjan, avec un repère clair et le numéro +225 du contact.',
  },
  {
    id: 1,
    number: '02',
    title: 'Validez votre prix fixe en FCFA',
    description:
      'Le tarif est calculé côté serveur sur la distance routière réelle avant confirmation. Un livreur disponible à proximité accepte aussitôt.',
  },
  {
    id: 2,
    number: '03',
    title: 'Suivez et sécurisez la remise',
    description:
      'Suivez la moto ou le véhicule sur la carte en temps réel. La livraison est validée par photo au ramassage, photo à la remise et code PIN 4 chiffres.',
  },
];

const TYPED_QUERY = 'Colis chaussures · Cocody Angré → Marcory Zone 4';
const REF_DATE = new Date('2026-12-26T14:00:00Z');

/**
 * 9. Étapes synchronisées « Comment ça marche » :
 * - 3 étapes à gauche (l'active montre son texte + barre verticale 6 s), 1 téléphone à droite
 * - Champ simulé qui tape une demande lettre par lettre sur l'étape 1
 * - Avance toutes les 6 s, s'arrête au survol, au focus et après un clic
 * - Mobile (< 768 px) : les 3 étapes ouvertes, empilées.
 */
export function SyncedStepsSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [active, setActive] = useState(0);
  const [userStopped, setUserStopped] = useState(false);
  const [hoverOrFocus, setHoverOrFocus] = useState(false);
  const [inView, setInView] = useState(true);
  const [typedLen, setTypedLen] = useState(0);

  const sampleQuote = useMemo(
    () => computeQuote('moto', 9600, {}, REF_DATE),
    [],
  );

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

  const paused = userStopped || hoverOrFocus || !inView;

  useEffect(() => {
    if (paused) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      setActive((prev) => (prev + 1) % STEPS.length);
    }, 6000);
    return () => window.clearInterval(id);
  }, [paused]);

  // Effet de saisie lettre par lettre sur l'étape 0
  useEffect(() => {
    if (active !== 0) {
      setTypedLen(TYPED_QUERY.length);
      return;
    }
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setTypedLen(TYPED_QUERY.length);
      return;
    }
    setTypedLen(0);
    const id = window.setInterval(() => {
      setTypedLen((len) => {
        if (len >= TYPED_QUERY.length) {
          window.clearInterval(id);
          return len;
        }
        return len + 1;
      });
    }, 55);
    return () => window.clearInterval(id);
  }, [active]);

  return (
    <section
      ref={sectionRef}
      id="comment-ca-marche"
      onMouseEnter={() => setHoverOrFocus(true)}
      onMouseLeave={() => setHoverOrFocus(false)}
      onFocus={() => setHoverOrFocus(true)}
      onBlur={() => setHoverOrFocus(false)}
      className="nomax-panel nomax-scroll-reveal px-4 py-14 sm:px-8 sm:py-20"
    >
      <div className="mx-auto max-w-6xl">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: 'var(--brand-text)' }}>
            Simple et lisible
          </p>
          <h2 className="mt-2.5 text-2xl font-normal uppercase tracking-wide sm:text-4xl">
            Comment ça marche
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 items-center gap-10 md:grid-cols-12">
          {/* 3 étapes à gauche */}
          <div className="space-y-3 md:col-span-7">
            {STEPS.map((step) => {
              const isActive = active === step.id;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => {
                    setActive(step.id);
                    setUserStopped(true);
                  }}
                  aria-current={isActive ? 'step' : undefined}
                  className="relative flex w-full gap-4 rounded-[14px] border p-5 text-left transition-colors"
                  style={{
                    borderColor: isActive ? 'var(--brand)' : 'var(--border)',
                    backgroundColor: isActive ? 'var(--surface-tint-b)' : 'var(--surface)',
                  }}
                >
                  {/* Barre verticale de progression */}
                  <div
                    className="relative w-1 shrink-0 overflow-hidden rounded-full"
                    style={{ backgroundColor: 'var(--border)' }}
                  >
                    {isActive && (
                      <div
                        key={`${step.id}-${paused ? 'p' : 'r'}`}
                        className={`step-progress-bar absolute inset-0 rounded-full ${paused ? 'is-paused-anim' : ''}`}
                        style={{
                          backgroundColor: 'var(--brand)',
                          ...(userStopped ? { animation: 'none', transform: 'scaleY(1)' } : {}),
                        }}
                      />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-3">
                      <span
                        className="font-mono text-xs font-bold"
                        style={{ color: isActive ? 'var(--brand-text)' : 'var(--text-secondary)' }}
                      >
                        {step.number}
                      </span>
                      <h3 className="text-lg font-bold" style={{ color: 'var(--text)' }}>
                        {step.title}
                      </h3>
                    </div>

                    {/* Sur mobile (< md), toutes les étapes restent ouvertes ; sur desktop, seule l'active affiche son texte */}
                    <p
                      className={`mt-2 text-sm leading-relaxed ${isActive ? 'block' : 'block md:hidden'}`}
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {step.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Smartphone 2D réaliste synchronisé à droite */}
          <div className="flex justify-center md:col-span-5">
            <RealisticPhoneFrame className="w-full max-w-[290px]">
              <div className="flex h-full flex-col justify-between bg-white text-[#0F172A]">
                {/* Barre système + Dynamic Island */}
                <div className="flex items-center justify-between px-[5.5cqw] pt-[3.2cqw] pb-[1.4cqw] text-[3cqw] font-bold text-[#0F172A]">
                  <span>9:41</span>
                  <div className="flex h-[4.4cqw] w-[26cqw] items-center justify-end rounded-full bg-[#090D16] px-[2.2cqw]">
                    <span className="h-[2cqw] w-[2cqw] rounded-full bg-[#1E3A5F] ring-[0.6cqw] ring-[#1E293B]" />
                  </div>
                  <div className="flex items-center gap-[1.3cqw]">
                    <Signal className="h-[3cqw] w-[3cqw]" />
                    <Wifi className="h-[3cqw] w-[3cqw]" />
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between px-[5.5cqw] pt-[3cqw] pb-[4.5cqw]">
                  {active === 0 && (
                    <>
                      <div className="space-y-[3.8cqw]">
                        <span className="inline-block rounded-full bg-[#1D4ED8] px-[3cqw] py-[1cqw] text-[3.1cqw] font-bold uppercase text-white">
                          Étape 01 · Demande
                        </span>
                        <p className="text-[4.8cqw] font-extrabold leading-tight text-[#0F172A]">
                          Nouvelle livraison
                        </p>
                        <div className="rounded-[4cqw] border border-[#F05A28] bg-[#F8FAFC] p-[3.8cqw]">
                          <p className="text-[2.9cqw] font-bold uppercase text-[#64748B]">
                            Votre demande
                          </p>
                          <p className="mt-[1.4cqw] min-h-[11cqw] text-[3.6cqw] font-bold leading-snug text-[#0F172A]">
                            {TYPED_QUERY.slice(0, typedLen)}
                            <span className="ml-0.5 inline-block h-[3.8cqw] w-[0.7cqw] animate-pulse bg-[#F05A28] align-middle" />
                          </p>
                        </div>
                        <div className="flex items-center gap-[2cqw] text-[3.2cqw] font-semibold text-[#475569]">
                          <MapPin className="h-[3.6cqw] w-[3.6cqw] text-[#1D4ED8]" />
                          <span>21 communes du Grand Abidjan</span>
                        </div>
                      </div>
                      <div className="space-y-[2.2cqw]">
                        <div className="rounded-[3.4cqw] bg-[#F05A28] py-[2.8cqw] text-center text-[3.6cqw] font-bold text-white">
                          Calculer le prix fixe
                        </div>
                        <div className="mx-auto h-[1.1cqw] w-[32cqw] rounded-full bg-[#0F172A]/20" />
                      </div>
                    </>
                  )}

                  {active === 1 && (
                    <>
                      <div className="space-y-[3.8cqw]">
                        <span className="inline-block rounded-full bg-[#F05A28] px-[3cqw] py-[1cqw] text-[3.1cqw] font-bold uppercase text-white">
                          Étape 02 · Prix fixe
                        </span>
                        <p className="text-[4.8cqw] font-extrabold leading-tight text-[#0F172A]">
                          Devis serveur garanti
                        </p>
                        <div className="rounded-[4.2cqw] border border-[#F05A28]/25 bg-[#FFF4EE] p-[4.2cqw]">
                          <p className="text-[3.1cqw] font-semibold text-[#475569]">
                            Moto · {sampleQuote.billedKm} km · Abidjan
                          </p>
                          <p className="mt-[1cqw] font-mono text-[7.6cqw] font-extrabold text-[#EA580C]">
                            {formatFcfa(sampleQuote.totalFcfa)}
                          </p>
                          <p className="mt-[1.4cqw] text-[3cqw] font-semibold text-[#64748B]">
                            Wave · Orange Money · MTN · Moov · Espèces
                          </p>
                        </div>
                      </div>
                      <div className="space-y-[2.2cqw]">
                        <div className="flex items-center justify-center gap-[2cqw] rounded-[3.4cqw] bg-[#1D4ED8] py-[2.8cqw] text-[3.5cqw] font-bold text-white">
                          <Navigation className="h-[3.8cqw] w-[3.8cqw]" />
                          Livreur trouvé à 4 min
                        </div>
                        <div className="mx-auto h-[1.1cqw] w-[32cqw] rounded-full bg-[#0F172A]/20" />
                      </div>
                    </>
                  )}

                  {active === 2 && (
                    <>
                      <div className="space-y-[3.5cqw]">
                        <span className="inline-block rounded-full bg-emerald-600 px-[3cqw] py-[1cqw] text-[3.1cqw] font-bold uppercase text-white">
                          Étape 03 · Remise sécurisée
                        </span>
                        <p className="text-[4.8cqw] font-extrabold leading-tight text-[#0F172A]">
                          Suivi en direct &amp; PIN
                        </p>
                        <div className="space-y-[2.4cqw] rounded-[4.2cqw] border border-[#E2E8F0] bg-[#F8FAFC] p-[3.8cqw]">
                          <div className="flex items-center gap-[2cqw] text-[3.4cqw] font-bold text-[#0F172A]">
                            <CheckCircle2 className="h-[3.8cqw] w-[3.8cqw] text-emerald-500" />
                            <span>Photo prise au ramassage</span>
                          </div>
                          <div className="flex items-center gap-[2cqw] text-[3.4cqw] font-bold text-[#0F172A]">
                            <CheckCircle2 className="h-[3.8cqw] w-[3.8cqw] text-emerald-500" />
                            <span>Position GPS partagée</span>
                          </div>
                          <div className="flex items-center gap-[2cqw] text-[3.4cqw] font-bold text-[#0F172A]">
                            <ShieldCheck className="h-[3.8cqw] w-[3.8cqw] text-[#F05A28]" />
                            <span>Code PIN destinataire : 4829</span>
                          </div>
                        </div>
                      </div>
                      <div className="space-y-[2.2cqw]">
                        <div className="rounded-[3.4cqw] bg-emerald-600 py-[2.8cqw] text-center text-[3.6cqw] font-bold text-white">
                          Colis livré &amp; photo archivée
                        </div>
                        <div className="mx-auto h-[1.1cqw] w-[32cqw] rounded-full bg-[#0F172A]/20" />
                      </div>
                    </>
                  )}
                </div>
              </div>
            </RealisticPhoneFrame>
          </div>
        </div>
      </div>
    </section>
  );
}
