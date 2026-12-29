import { Card, MotoIcon } from '@boro/ui';
import { ArrowRight, Banknote, Clock, ShieldCheck, Smartphone } from 'lucide-react';
import type { Metadata } from 'next';

import { DriverSignupForm } from '@/components/DriverSignupForm';
import { SITE_LINKS } from '@/lib/links';

export const metadata: Metadata = {
  title: 'Devenir livreur partenaire | FastLivrô Abidjan',
  description:
    'Rejoignez FastLivrô Livreur à Abidjan : des courses de colis tous les jours sans chercher de client, prix connu d’avance et retrait chaque jour sur Wave.',
};

const HIGHLIGHTS = [
  {
    title: 'Des courses tous les jours',
    description:
      'Activez le bouton « En ligne » quand vous voulez : l’application sonne dès qu’un colis est proche de vous.',
    icon: Clock,
  },
  {
    title: 'Paiement chaque jour sur Wave',
    description:
      'Votre gain net est connu avant même d’accepter la course. Retirez vos gains chaque jour sur Wave ou Orange Money.',
    icon: Banknote,
  },
  {
    title: '100 % colis, zéro stress',
    description:
      'Uniquement de la livraison de colis, des règles claires, des clients vérifiés et une équipe support dédiée à Abidjan.',
    icon: ShieldCheck,
  },
];

const STEPS = [
  'Téléphone + code SMS, selfie en direct et pièces (CNI/passeport, permis).',
  'Informations du véhicule (plaque, photos, carte grise, assurance) et numéro Wave / Mobile Money.',
  'Vérification rapide par notre équipe + session d’accueil au bureau à Abidjan.',
  'Passez « En ligne » et encaissez dès votre première journée.',
];

export default function BecomeDriverPage() {
  return (
    <div className="pb-16">
      <section className="relative overflow-hidden bg-[#121726] py-12 text-white lg:py-16">
        <div
          aria-hidden="true"
          className="nomax-glow-drift pointer-events-none absolute -top-24 left-1/2 h-[320px] w-[580px] -translate-x-1/2 rounded-full bg-[#F2541B] blur-[115px]"
        />
        <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
          <span className="nomax-hero-rise inline-flex items-center gap-2 rounded-full border border-[#F2541B]/45 bg-[#F2541B]/15 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wide text-[#FF9B70]">
            <MotoIcon className="h-4 w-4" />
            Recrutement Abidjan
          </span>

          <h1 className="nomax-hero-rise-1 mt-4 max-w-3xl text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Des courses tous les jours sans chercher de client,{' '}
            <span className="text-[#FF7843]">payé chaque jour sur votre Wave.</span>
          </h1>

          <p className="nomax-hero-rise-2 mt-4 max-w-2xl text-lg text-white/80">
            Roulez en indépendant avec votre moto, tricycle, voiture ou bâchée sur Port-Bouët,
            Marcory, Koumassi, Treichville, Plateau, Cocody, Adjamé, Yopougon et Abobo.
          </p>

          <div className="nomax-hero-rise-3 mt-6 flex flex-col gap-3 sm:flex-row">
            <a
              href={SITE_LINKS.driverAppUrl}
              className="nomax-btn-magnetic inline-flex min-h-[56px] items-center justify-center gap-2 rounded-xl bg-brand-500 px-6 py-3.5 text-base font-extrabold text-white shadow-warm hover:bg-brand-600"
            >
              Ouvrir FastLivrô Livreur
              <ArrowRight className="h-5 w-5" />
            </a>
            <a
              href={SITE_LINKS.driverSignupUrl}
              className="nomax-btn-magnetic inline-flex min-h-[56px] items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 text-base font-bold text-white backdrop-blur-sm hover:bg-white/20"
            >
              <Smartphone className="h-5 w-5 text-brand-400" />
              Démarrer mon inscription mobile
            </a>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-5 md:grid-cols-3">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <Card
                key={item.title}
                variant="default"
                padding="lg"
                className="nomax-card-lift bg-white"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <Icon className="h-5 w-5" />
                </span>
                <h2 className="mt-4 text-lg font-extrabold text-ink-950">{item.title}</h2>
                <p className="mt-2 text-sm text-ink-600">{item.description}</p>
              </Card>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-4 sm:px-6">
        <DriverSignupForm />
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-12 sm:px-6">
        <Card variant="default" padding="lg" className="bg-white">
          <h2 className="text-2xl font-extrabold text-ink-950">Comment démarrer en 4 étapes</h2>
          <ol className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, index) => (
              <li
                key={step}
                className="nomax-card-lift rounded-2xl border p-4"
                style={{
                  borderColor: 'var(--border)',
                  backgroundColor: 'var(--surface-muted)',
                }}
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-brand-500 font-mono text-sm font-bold text-white">
                  {index + 1}
                </span>
                <p className="mt-3 text-sm font-medium text-ink-800">{step}</p>
              </li>
            ))}
          </ol>
        </Card>
      </section>
    </div>
  );
}
