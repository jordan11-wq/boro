import { DEFAULT_PRICING, VEHICLE_META, VEHICLE_TYPES, formatFcfa } from '@boro/core';
import { Card, MotoIcon, VehicleIllustration } from '@boro/ui';
import {
  ArrowRight,
  Banknote,
  CheckCircle2,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Smartphone,
  Store,
} from 'lucide-react';
import Link from 'next/link';

import { PriceEstimator } from '@/components/PriceEstimator';
import { SiteFaq } from '@/components/SiteFaq';
import { SITE_LINKS } from '@/lib/links';

const HERO_KPI = [
  { value: '1 000 FCFA', label: 'Forfait Moto (5 km inclus)' },
  { value: '21 communes', label: 'Grand Abidjan couvert' },
  { value: '4 chiffres', label: 'Code SMS de remise sécurisée' },
  { value: '24 h', label: 'Reversement COD Wave / OM' },
] as const;

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Indiquez le départ et l’arrivée',
    description:
      'Recherchez n’importe quel quartier ou posez vos points sur la carte d’Abidjan avec un repère clair (pharmacie, carrefour, portail).',
    meta: 'Adapté aux adresses d’Abidjan',
    icon: MapPin,
  },
  {
    step: '02',
    title: 'Voyez votre prix fixe et commandez',
    description:
      'Choisissez Moto, Tricycle, Voiture ou Bâchée dès 1 000 FCFA. Les livreurs vérifiés proches de vous reçoivent la course instantanément.',
    meta: 'Zéro négociation',
    icon: MotoIcon,
  },
  {
    step: '03',
    title: 'Suivez le colis jusqu’à la remise',
    description:
      'Position GPS en direct partageable sur WhatsApp + preuve de livraison obligatoire par code SMS à 4 chiffres et photo.',
    meta: 'Suivi GPS temps réel',
    icon: ShieldCheck,
  },
] as const;

const SELLER_BENEFITS = [
  {
    title: 'Encaissement à la livraison (COD)',
    description:
      'Le livreur encaisse le prix de votre produit auprès de votre client et Nomax vous reverse sous 24 h sur Wave ou Orange Money.',
    icon: Banknote,
  },
  {
    title: 'Lien de suivi WhatsApp',
    description:
      'Partagez en un clic la position GPS en direct à votre acheteur — sans qu’il ait besoin de télécharger l’application.',
    icon: MapPin,
  },
  {
    title: 'Preuve par code à 4 chiffres + photo',
    description:
      'Chaque ramassage et chaque remise est prouvé par photo et code SMS destiné au destinataire.',
    icon: ShieldCheck,
  },
];

export default function HomePage() {
  return (
    <div className="pb-16">
      {/* =================================================================== */}
      {/* HERO PHOTO PLEIN ÉCRAN CINÉMATIQUE — LIVREUR MOTO ABIDJAN           */}
      {/* =================================================================== */}
      <section className="relative flex min-h-[540px] items-center overflow-hidden bg-[#0B0F1A] text-white sm:min-h-[600px] lg:min-h-[640px]">
        <img
          src="/images/hero-nomax-abidjan.jpg"
          alt="Livreur moto Nomax à Abidjan avec colis"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[72%_25%] sm:object-[68%_25%] lg:object-right"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B0F1A]/95 via-[#0B0F1A]/74 via-[46%] to-[#0B0F1A]/15"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0B0F1A]/40 via-transparent to-[#0B0F1A]/80"
        />

        <div className="relative z-10 mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
          <div className="max-w-xl space-y-6">
            <div className="nomax-hero-rise inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/35 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wide text-white backdrop-blur-md">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              100 % livraison de colis · Grand Abidjan
            </div>

            <h1 className="nomax-hero-rise-1 text-4xl font-extrabold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-[56px]">
              Envoyez vos colis partout à Abidjan,{' '}
              <span className="text-[#FF7843]">prix fixe avant de valider.</span>
            </h1>

            <p className="nomax-hero-rise-2 text-base leading-relaxed text-white/85 sm:text-lg">
              Particuliers et vendeurs en ligne (Facebook, TikTok, WhatsApp) : commandez un livreur
              vérifié en quelques secondes, suivez-le en direct sur la carte et payez en Wave,
              Orange Money, MTN MoMo, Moov Money ou espèces.
            </p>

            <div className="nomax-hero-rise-3 flex flex-col gap-3 sm:flex-row">
              <a
                href={SITE_LINKS.clientOrderUrl}
                className="nomax-btn-magnetic inline-flex min-h-[56px] items-center justify-center gap-2 rounded-xl bg-brand-500 px-7 py-3.5 text-base font-extrabold text-white shadow-[0_14px_34px_rgba(242,84,27,0.48)] hover:bg-brand-600"
              >
                Commander maintenant
                <ArrowRight className="h-5 w-5" />
              </a>
              <a
                href={SITE_LINKS.whatsappOrderUrl}
                target="_blank"
                rel="noreferrer"
                className="nomax-btn-magnetic inline-flex min-h-[56px] items-center justify-center gap-2 rounded-xl border border-white/30 bg-black/30 px-6 py-3.5 text-base font-bold text-white backdrop-blur-md hover:border-emerald-400 hover:bg-emerald-500/20"
              >
                <MessageCircle className="h-5 w-5 text-emerald-400" />
                Commander par WhatsApp
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1 text-sm text-white/85">
              <a
                href="#estimer"
                className="inline-flex items-center gap-1.5 font-bold text-white underline decoration-[#FF7843] underline-offset-4 hover:text-[#FF9B70]"
              >
                <Smartphone className="h-4 w-4 text-[#FF7843]" />
                Estimer mon tarif en FCFA
              </a>
              <span className="text-white/35">•</span>
              <span>
                Dès {formatFcfa(DEFAULT_PRICING.moto.baseFcfa)} les{' '}
                {DEFAULT_PRICING.moto.includedKm} km
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Bandeau repères clés */}
      <section className="mx-auto -mt-8 max-w-6xl px-4 sm:px-6">
        <div className="relative z-20 grid grid-cols-2 gap-4 rounded-2xl border border-[#E5E0D8] bg-white p-5 shadow-elevated lg:grid-cols-4 lg:divide-x lg:divide-ink-100">
          {HERO_KPI.map((kpi) => (
            <div key={kpi.label} className="px-2 text-center">
              <p className="font-mono text-xl font-extrabold text-brand-600 sm:text-2xl">
                {kpi.value}
              </p>
              <p className="mt-1 text-xs font-semibold text-ink-600">{kpi.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Simulateur de tarif interactif */}
      <section id="estimer" className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <p className="text-xs font-bold uppercase tracking-wider text-brand-600">
              Tarifs transparents Abidjan
            </p>
            <h2 className="text-3xl font-extrabold text-ink-950">
              Connaissez le prix exact avant d&apos;appeler le livreur
            </h2>
            <p className="text-sm leading-relaxed text-ink-600 sm:text-base">
              Forfait Moto à {formatFcfa(DEFAULT_PRICING.moto.baseFcfa)} pour les{' '}
              {DEFAULT_PRICING.moto.includedKm} premiers kilomètres, puis{' '}
              {formatFcfa(DEFAULT_PRICING.moto.perKmFcfa)}/km avec −20 % automatique au-delà de
              20 km. Valable sur les 21 communes du Grand Abidjan.
            </p>
            <div className="space-y-2 pt-1 text-sm font-semibold text-ink-800">
              <p className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Yopougon → Bingerville dès 2 100 FCFA en Moto
              </p>
              <p className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                6 types de véhicules : Moto à Camion
              </p>
              <p className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Frais de priorité 100 % reversés au livreur
              </p>
            </div>
          </div>
          <div className="lg:col-span-7">
            <PriceEstimator />
          </div>
        </div>
      </section>

      {/* Comment ça marche */}
      <section id="comment-ca-marche" className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-brand-600">
            Simple et rapide
          </p>
          <h2 className="mt-1 text-3xl font-extrabold text-ink-950">
            Comment envoyer un colis avec Nomax
          </h2>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {HOW_IT_WORKS.map((item) => {
            const Icon = item.icon;
            return (
              <Card
                key={item.step}
                variant="default"
                padding="lg"
                className="nomax-card-lift bg-white"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                    <Icon className="h-6 w-6" />
                  </span>
                  <span className="font-mono text-2xl font-extrabold text-ink-200">
                    {item.step}
                  </span>
                </div>
                <h3 className="mt-5 text-lg font-extrabold text-ink-950">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-600">{item.description}</p>
                <span className="mt-4 inline-block rounded-full bg-[#FAF8F5] px-3 py-1 text-xs font-bold text-ink-700">
                  {item.meta}
                </span>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Grille véhicules avec visuels 3D studio */}
      <section id="tarifs" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-brand-600">
              Flotte multi-véhicules
            </p>
            <h2 className="mt-1 text-3xl font-extrabold text-ink-950">
              Un véhicule adapté à chaque colis
            </h2>
            <p className="mt-2 text-base text-ink-600">
              De l’enveloppe urgente au déménagement complet, choisissez le véhicule exact selon le
              poids et le volume de votre colis.
            </p>
          </div>
          <a
            href={SITE_LINKS.clientOrderUrl}
            className="nomax-btn-magnetic inline-flex min-h-[48px] shrink-0 items-center gap-2 rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-extrabold text-white shadow-warm hover:bg-brand-600"
          >
            Choisir et commander
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {VEHICLE_TYPES.map((type) => {
            const meta = VEHICLE_META[type];
            const rule = type === 'camion' ? null : DEFAULT_PRICING[type];

            return (
              <Card
                key={type}
                variant="default"
                padding="md"
                className={`nomax-card-lift flex flex-col justify-between bg-white ${
                  meta.mvpActive ? 'border-brand-500 ring-1 ring-brand-500/20' : 'border-ink-200'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-extrabold text-ink-950">{meta.label}</h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        meta.mvpActive
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-ink-100 text-ink-600'
                      }`}
                    >
                      {meta.mvpActive ? 'Disponible' : 'Sur demande'}
                    </span>
                  </div>
                  <div className="my-3 flex items-center justify-center rounded-2xl bg-[#FAF8F5] py-3">
                    <VehicleIllustration type={type} className="h-16 w-24" />
                  </div>
                  <p className="text-sm text-ink-600">{meta.usage}</p>
                  <p className="mt-2 text-xs font-semibold text-ink-500">
                    Charge max : {meta.maxWeightKg.toLocaleString('fr-FR')} kg ·{' '}
                    {meta.maxDimensionsLabel}
                  </p>
                </div>

                <div className="mt-4 border-t border-ink-100 pt-3">
                  {rule ? (
                    <>
                      <p className="font-mono text-lg font-extrabold text-ink-950">
                        {formatFcfa(rule.baseFcfa)}
                      </p>
                      <p className="text-xs text-ink-500">
                        {rule.includedKm} km inclus · +{formatFcfa(rule.perKmFcfa)}/km
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="text-lg font-extrabold text-ink-950">Sur devis</p>
                      <p className="text-xs text-ink-500">Déménagement &amp; entreprises</p>
                    </>
                  )}
                  <a
                    href={type === 'camion' ? SITE_LINKS.whatsappOrderUrl : SITE_LINKS.clientOrderUrl}
                    target={type === 'camion' ? '_blank' : undefined}
                    rel={type === 'camion' ? 'noreferrer' : undefined}
                    className="mt-3 inline-flex w-full items-center justify-center gap-1 rounded-xl border border-ink-200 bg-[#FAF8F5] py-2 text-xs font-bold text-ink-900 transition hover:border-brand-500 hover:bg-brand-50 hover:text-brand-700"
                  >
                    {type === 'camion' ? 'Demander un devis' : `Commander en ${meta.label}`}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Vendeurs en ligne */}
      <section id="vendeurs" className="border-y border-ink-200 bg-white py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-600">
                <Store className="h-4 w-4" />
                Conçu pour les e-commerçants d&apos;Abidjan
              </span>
              <h2 className="mt-1 text-3xl font-extrabold text-ink-950">
                Vendez sur Facebook, TikTok et WhatsApp. Nomax livre et encaisse.
              </h2>
            </div>
            <a
              href={SITE_LINKS.clientSignupUrl}
              className="nomax-btn-magnetic inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-ink-950 px-5 py-3 text-sm font-bold text-white hover:bg-ink-800"
            >
              Créer mon compte Pro gratuit
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {SELLER_BENEFITS.map((item) => {
              const Icon = item.icon;
              return (
                <Card
                  key={item.title}
                  variant="default"
                  padding="lg"
                  className="nomax-card-lift bg-[#FAF8F5]"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-lg font-extrabold text-ink-950">{item.title}</h3>
                  <p className="mt-2 text-sm text-ink-600">{item.description}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ interactive */}
      <section id="faq" className="mx-auto max-w-4xl px-4 pt-14 sm:px-6">
        <div className="mb-6 text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-brand-600">
            Questions fréquentes
          </p>
          <h2 className="mt-1 text-3xl font-extrabold text-ink-950">
            Tout savoir avant d’envoyer votre colis
          </h2>
        </div>
        <SiteFaq />
      </section>

      {/* Bandeau recrutement livreur */}
      <section className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-[#121726] p-8 text-white shadow-elevated md:p-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-brand-500/25 blur-[80px]"
          />
          <div className="relative z-10 flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-xl space-y-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-400">
                <MotoIcon className="h-4 w-4" />
                Nomax Livreur
              </span>
              <h2 className="text-2xl font-extrabold sm:text-3xl">
                Vous avez une moto, un tricycle ou une voiture ?
              </h2>
              <p className="text-sm text-white/75 sm:text-base">
                Des courses tous les jours sans chercher de client, prix connu d&apos;avance,
                paiement chaque jour sur votre Wave ou Orange Money.
              </p>
              <div className="flex flex-wrap gap-4 pt-1 text-xs font-semibold text-white/85">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-brand-400" />
                  Inscription 100 % mobile
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-brand-400" />
                  100 % des pourboires pour vous
                </span>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap gap-3">
              <Link
                href="/devenir-livreur"
                className="nomax-btn-magnetic inline-flex min-h-[56px] items-center justify-center gap-2 rounded-xl bg-brand-500 px-6 py-3.5 text-base font-extrabold text-white shadow-warm hover:bg-brand-600"
              >
                Devenir livreur
                <ArrowRight className="h-5 w-5" />
              </Link>
              <a
                href={SITE_LINKS.driverAppUrl}
                className="nomax-btn-magnetic inline-flex min-h-[56px] items-center justify-center rounded-xl border border-white/25 bg-white/10 px-5 py-3.5 text-sm font-bold text-white hover:bg-white/20"
              >
                Ouvrir l’appli Livreur
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
