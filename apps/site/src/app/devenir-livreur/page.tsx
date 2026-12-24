import { Card, MotoIcon } from '@boro/ui';
import { ArrowRight, Banknote, Clock, ShieldCheck, Smartphone } from 'lucide-react';
import type { Metadata } from 'next';

import { DriverSignupForm } from '@/components/DriverSignupForm';
import { SITE_LINKS } from '@/lib/links';

export const metadata: Metadata = {
  title: 'Devenir livreur partenaire – Nomax Abidjan',
  description:
    'Rejoignez Nomax Livreur à Abidjan : des courses de colis tous les jours sans chercher de client, prix connu d’avance et retrait chaque jour sur Wave.',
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
      <section className="border-b border-ink-200 bg-gradient-to-b from-[#FFFBF7] to-[#FAF8F5] py-12 lg:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wide text-brand-700">
            <MotoIcon className="h-4 w-4" />
            Recrutement Abidjan
          </span>

          <h1 className="mt-4 max-w-3xl text-4xl font-extrabold tracking-tight text-ink-950 sm:text-5xl">
            Des courses tous les jours sans chercher de client,{' '}
            <span className="text-brand-600">payé chaque jour sur votre Wave.</span>
          </h1>

          <p className="mt-4 max-w-2xl text-lg text-ink-700">
            Roulez en indépendant avec votre moto, tricycle, voiture ou bâchée sur Port-Bouët,
            Marcory, Koumassi, Treichville, Plateau, Cocody, Adjamé, Yopougon et Abobo.
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <a
              href={SITE_LINKS.driverAppUrl}
              className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-xl bg-brand-500 px-6 py-3.5 text-base font-bold text-white shadow-warm transition hover:bg-brand-600"
            >
              Ouvrir Nomax Livreur
              <ArrowRight className="h-5 w-5" />
            </a>
            <a
              href={SITE_LINKS.playStoreDriverUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-xl border border-ink-300 bg-white px-6 py-3.5 text-base font-bold text-ink-900 transition hover:border-brand-500 hover:text-brand-600"
            >
              <Smartphone className="h-5 w-5 text-brand-600" />
              Télécharger sur Android
            </a>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-5 md:grid-cols-3">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} variant="default" padding="lg" className="bg-white">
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
              <li key={step} className="rounded-2xl bg-[#FAF8F5] p-4">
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
