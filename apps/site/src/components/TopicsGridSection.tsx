'use client';

import {
  DEFAULT_PRICING,
  DEFAULT_VEHICLE_TYPES,
  VEHICLE_META,
  VEHICLE_TYPES,
  formatFcfa,
} from '@boro/core';
import {
  ChevronDown,
  HelpCircle,
  MapPin,
  ShieldCheck,
  Store,
  Truck,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface TopicItem {
  id: string;
  anchor: string;
  title: string;
  summary: string;
  icon: LucideIcon;
  paragraphs: readonly string[];
  bullets?: readonly string[];
}

const TOPICS: readonly TopicItem[] = [
  {
    id: 'livraison',
    anchor: 'livraison',
    title: 'Zones couvertes',
    summary: 'Les 21 communes du Grand Abidjan, même sans nom de rue.',
    icon: MapPin,
    paragraphs: [
      'FastLivrô dessert l’ensemble du Grand Abidjan : Abobo, Adjamé, Alépé, Anyama, Attécoubé, Azaguié, Bingerville, Bonoua, Brofodoumé, Cocody, Dabou, Grand-Bassam, Jacqueville, Koumassi, Marcory, N’Dotré, Plateau, Port-Bouët, Songon, Treichville et Yopougon.',
      'Pour chaque arrêt, placez le point sur la carte et ajoutez un repère clair (pharmacie, carrefour, portail, couleur d’immeuble) ainsi que le numéro +225 du contact.',
    ],
  },
  {
    id: 'vehicules',
    anchor: 'vehicules',
    title: '6 types de véhicules',
    summary: 'Du pli urgent en moto au déménagement en camion.',
    icon: Truck,
    paragraphs: [
      'Choisissez exactement le gabarit adapté à votre colis ; les dimensions maximales, le poids et le tarif de base sont affichés avant validation.',
    ],
    bullets: VEHICLE_TYPES.map((vt) => {
      const m = VEHICLE_META[vt];
      const v = DEFAULT_VEHICLE_TYPES[vt];
      const p = DEFAULT_PRICING[vt];
      return `${m.label} (max ${m.maxWeightKg} kg · ${v.lengthCm}×${v.widthCm}×${v.heightCm} cm) : dès ${formatFcfa(p.baseFcfa)} (${p.includedKm} km inclus), puis ${formatFcfa(p.perKmFcfa)}/km`;
    }),
  },
  {
    id: 'vendeurs',
    anchor: 'vendeurs',
    title: 'Vendeurs en ligne (COD)',
    summary: 'Encaissement auprès du client et suivi transparent du reversement.',
    icon: Store,
    paragraphs: [
      'Vous vendez sur WhatsApp, Facebook ou TikTok ? Activez l’option Encaissement vendeur : le livreur collecte le montant de votre marchandise auprès de votre client.',
      'Les frais d’encaissement sont de 200 F jusqu’à 20 000 F encaissés, puis +1 % sur la part au-delà. Le montant collecté est suivi séparément et reversé sur votre compte.',
    ],
  },
  {
    id: 'securite',
    anchor: 'securite',
    title: 'Preuves & assurance colis',
    summary: 'Photo obligatoire, code PIN destinataire et assurance optionnelle.',
    icon: ShieldCheck,
    paragraphs: [
      'Chaque livraison inclut une photo au ramassage, une photo à la remise et un code PIN à 4 chiffres transmis au destinataire. En cas de destinataire injoignable après 2 tentatives tracées, le colis retourne à l’expéditeur.',
      'Une assurance colis (1 % de la valeur déclarée, minimum 200 F) est proposée en option et devient obligatoire au-delà de 100 000 F déclarés, avec retour le jour même avant 20 h si non livré.',
    ],
  },
  {
    id: 'paiement',
    anchor: 'paiement',
    title: 'Moyens de paiement',
    summary: 'Wave, Orange Money, MTN MoMo, Moov Money et espèces.',
    icon: Wallet,
    paragraphs: [
      'Réglez directement par Mobile Money ou en espèces au ramassage ou à la livraison. Le prix affiché au client avant validation est le prix final (hors attente prolongée au-delà de 10 min gratuites ou arrêt ajouté en cours de route).',
    ],
  },
  {
    id: 'faq',
    anchor: 'faq',
    title: 'Questions fréquentes',
    summary: 'Annulations, nuit, pluie, multi-arrêts et facturation.',
    icon: HelpCircle,
    paragraphs: [
      'Annulation gratuite tant qu’aucun livreur n’a accepté ; après acceptation, des frais compensatoires (300 F véhicules légers / 1 000 F gros véhicules) sont reversés au livreur.',
      'Vous pouvez ajouter jusqu’à 4 arrêts supplémentaires (+300 F par arrêt). Entre 22 h et 6 h, une majoration de nuit de +20 % s’applique. En cas de forte pluie sur une zone activée, un bonus pluie de +200 F (100 % livreur) s’affiche avant validation.',
    ],
  },
];

/**
 * 8. Grille de sujets « Que voulez-vous savoir ? » :
 * - 6 cartes vrais boutons (aria-expanded), penchement 5° + montée 5 px + icône +14 % au survol
 * - Un clic déplie le panneau juste dessous en 0,62 s et ferme le précédent
 * - Ancres URL (#vendeurs, #faq, #vehicules...) ouvrent directement le sujet
 * - Sol en perspective clair derrière la grille.
 */
export function TopicsGridSection() {
  const [openId, setOpenId] = useState<string | null>(null);
  const drawerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const syncHash = () => {
      const hash = window.location.hash.replace(/^#/, '');
      const match = TOPICS.find((t) => t.anchor === hash || t.id === hash);
      if (match) {
        setOpenId(match.id);
      }
    };
    syncHash();
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  const handleSelect = (id: string) => {
    setOpenId((prev) => {
      const next = prev === id ? null : id;
      if (next) {
        window.setTimeout(() => {
          drawerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 80);
      }
      return next;
    });
  };

  const activeTopic = TOPICS.find((t) => t.id === openId) ?? null;

  return (
    <section id="sujets" className="nomax-panel nomax-scroll-reveal relative px-4 py-14 sm:px-8 sm:py-20">
      {/* Ancres directes accessibles (#vendeurs, #faq, #vehicules, etc.) */}
      {TOPICS.map((t) => (
        <span key={t.anchor} id={t.anchor} className="sr-only" aria-hidden="true" />
      ))}

      {/* Sol en perspective dans les couleurs claires du thème */}
      <div className="perspective-floor-wrap absolute inset-0" aria-hidden="true">
        <div className="perspective-floor-grid perspective-floor-light" />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: 'var(--brand-text)' }}>
            En détail
          </p>
          <h2 className="mt-2.5 text-2xl font-normal uppercase tracking-wide sm:text-4xl">
            Que voulez-vous savoir ?
          </h2>
          <p className="mt-3 text-base" style={{ color: 'var(--text-secondary)' }}>
            Cliquez sur un sujet pour afficher immédiatement les règles exactes appliquées sur FastLivrô.
          </p>
        </div>

        <div className="mt-9 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TOPICS.map((topic) => {
            const Icon = topic.icon;
            const isOpen = openId === topic.id;
            return (
              <button
                key={topic.id}
                type="button"
                aria-expanded={isOpen}
                aria-controls="nomax-topic-panel"
                onClick={() => handleSelect(topic.id)}
                className="topic-card flex min-h-[124px] flex-col justify-between rounded-[14px] border p-5 text-left"
                style={{
                  borderColor: isOpen ? 'var(--brand)' : 'var(--border)',
                  backgroundColor: isOpen ? 'var(--surface-tint-b)' : 'var(--surface)',
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <span
                    className="topic-icon flex h-11 w-11 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: isOpen ? 'var(--brand)' : 'var(--surface-muted)',
                      color: isOpen ? '#FFFFFF' : 'var(--brand-text)',
                    }}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
                    style={{ color: 'var(--text-secondary)' }}
                    aria-hidden="true"
                  />
                </div>
                <div className="mt-4">
                  <p className="text-base font-bold" style={{ color: 'var(--text)' }}>
                    {topic.title}
                  </p>
                  <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
                    {topic.summary}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Panneau dépliable juste sous la grille (0,62 s depuis le bord haut) */}
        {activeTopic && (
          <div
            ref={drawerRef}
            id="nomax-topic-panel"
            key={activeTopic.id}
            className="topic-drawer mt-5 rounded-[14px] border p-6 sm:p-8"
            style={{
              borderColor: 'var(--brand)',
              backgroundColor: 'var(--surface)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-xl font-bold" style={{ color: 'var(--text)' }}>
                {activeTopic.title}
              </h3>
              <button
                type="button"
                onClick={() => setOpenId(null)}
                className="min-h-[44px] rounded-xl border px-3.5 text-xs font-bold"
                style={{ borderColor: 'var(--border-strong)', color: 'var(--text-secondary)' }}
              >
                Fermer
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm leading-relaxed sm:text-base" style={{ color: 'var(--text-secondary)' }}>
              {activeTopic.paragraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>

            {activeTopic.bullets && (
              <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {activeTopic.bullets.map((b) => (
                  <li
                    key={b}
                    className="rounded-xl border px-3.5 py-2.5 text-xs font-semibold sm:text-sm"
                    style={{
                      borderColor: 'var(--border)',
                      backgroundColor: 'var(--surface-muted)',
                      color: 'var(--text)',
                    }}
                  >
                    {b}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
