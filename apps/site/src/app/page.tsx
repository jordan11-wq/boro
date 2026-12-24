import { DEFAULT_PRICING, formatFcfa, VEHICLE_META, VEHICLE_TYPES } from '@boro/core';
import { Card, MotoIcon } from '@boro/ui';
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
import { SITE_LINKS } from '@/lib/links';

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
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-ink-200/80 bg-gradient-to-b from-[#FFFBF7] via-[#FAF6F1] to-[#FAF8F5]">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-20">
          <div className="space-y-6 lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wide text-brand-700">
              100 % livraison de colis · Abidjan
            </span>

            <h1 className="text-4xl font-extrabold tracking-tight text-ink-950 sm:text-5xl">
              Envoyez vos colis partout à Abidjan,{' '}
              <span className="text-brand-600">prix fixe avant de valider.</span>
            </h1>

            <p className="text-lg text-ink-700">
              Particuliers et vendeurs en ligne (Facebook, TikTok, WhatsApp) : commandez un livreur
              vérifié en quelques secondes, suivez-le en direct sur la carte et payez en Wave,
              Orange Money, MTN MoMo, Moov Money ou espèces.
            </p>

            <div className="flex flex-col gap-3 sm:flex-row">
              <a
                href={SITE_LINKS.clientAppUrl}
                className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-xl bg-brand-500 px-6 py-3.5 text-base font-bold text-white shadow-warm transition hover:bg-brand-600"
              >
                Commander sur le web
                <ArrowRight className="h-5 w-5" />
              </a>
              <a
                href={SITE_LINKS.whatsappOrderUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-xl border border-ink-300 bg-white px-6 py-3.5 text-base font-bold text-ink-900 transition hover:border-emerald-600 hover:text-emerald-700"
              >
                <MessageCircle className="h-5 w-5 text-emerald-600" />
                Commander par WhatsApp
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2 text-sm text-ink-600">
              <a
                href={SITE_LINKS.playStoreClientUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold text-ink-800 underline decoration-brand-400 underline-offset-4 hover:text-brand-600"
              >
                <Smartphone className="h-4 w-4 text-brand-600" />
                Application Android (Google Play)
              </a>
              <span className="text-ink-300">•</span>
              <span>Dès {formatFcfa(DEFAULT_PRICING.moto.baseFcfa)} les {DEFAULT_PRICING.moto.includedKm} km</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <PriceEstimator />
          </div>
        </div>
      </section>

      {/* Grille véhicules */}
      <section id="tarifs" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-brand-600">
            Flotte multi-véhicules
          </p>
          <h2 className="mt-1 text-3xl font-extrabold text-ink-950">
            Un véhicule adapté à chaque colis
          </h2>
          <p className="mt-2 text-base text-ink-600">
            Lancement en moto express partout à Abidjan ; tricycle, voiture, bâchée et camion
            déployés progressivement.
          </p>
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
                className={`flex flex-col justify-between bg-white ${
                  meta.mvpActive ? 'border-brand-500 ring-1 ring-brand-500/20' : 'border-ink-200'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-extrabold text-ink-950">{meta.label}</h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        meta.mvpActive
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-ink-100 text-ink-600'
                      }`}
                    >
                      {meta.mvpActive ? 'Disponible' : 'Bientôt'}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-ink-600">{meta.usage}</p>
                  <p className="mt-3 text-xs font-semibold text-ink-500">
                    Charge max : {meta.maxWeightKg.toLocaleString('fr-FR')} kg ·{' '}
                    {meta.maxDimensionsLabel}
                  </p>
                </div>

                <div className="mt-5 border-t border-ink-100 pt-3">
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
                      <p className="text-xs text-ink-500">Déménagement & entreprises</p>
                    </>
                  )}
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
              href={SITE_LINKS.clientAppUrl}
              className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-ink-950 px-5 py-3 text-sm font-bold text-white transition hover:bg-ink-800"
            >
              Créer mon compte Pro gratuit
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {SELLER_BENEFITS.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.title} variant="default" padding="lg" className="bg-[#FAF8F5]">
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

      {/* Bandeau recrutement livreur */}
      <section className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-ink-950 p-8 text-white md:flex-row md:items-center md:p-10">
          <div className="max-w-xl space-y-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-400">
              <MotoIcon className="h-4 w-4" />
              Nomax Livreur
            </span>
            <h2 className="text-2xl font-extrabold sm:text-3xl">
              Vous avez une moto, un tricycle ou une voiture ?
            </h2>
            <p className="text-sm text-ink-300 sm:text-base">
              Des courses tous les jours sans chercher de client, prix connu d&apos;avance, paiement
              chaque jour sur votre Wave ou Orange Money.
            </p>
            <div className="flex flex-wrap gap-4 pt-1 text-xs font-semibold text-ink-200">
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

          <Link
            href="/devenir-livreur"
            className="inline-flex min-h-[56px] shrink-0 items-center justify-center gap-2 rounded-xl bg-brand-500 px-6 py-3.5 text-base font-bold text-white shadow-warm transition hover:bg-brand-600"
          >
            Devenir livreur
            <ArrowRight className="h-5 w-5" />
          </Link>
        </div>
      </section>
    </div>
  );
}
