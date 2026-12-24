'use client';

import {
  computeOrderPrice,
  formatCiPhone,
  formatFcfa,
  isValidCiPhone,
  normalizeCiPhone,
  VEHICLE_META,
  type FixedPriceVehicleType,
} from '@boro/core';
import { Card } from '@boro/ui';
import { CheckCircle2, MessageCircle, Wallet } from 'lucide-react';
import { useState, type FormEvent } from 'react';

import { SITE_LINKS } from '@/lib/links';

const DRIVER_VEHICLES: FixedPriceVehicleType[] = ['moto', 'tricycle', 'voiture', 'bachee'];
const COMMUNES = [
  'Port-Bouët',
  'Marcory',
  'Koumassi',
  'Treichville',
  'Plateau',
  'Cocody',
  'Adjamé',
  'Yopougon',
  'Abobo',
  'Bingerville',
];

export function DriverSignupForm() {
  const [ridesPerDay, setRidesPerDay] = useState<number>(12);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [commune, setCommune] = useState('Marcory');
  const [vehicle, setVehicle] = useState<FixedPriceVehicleType>('moto');
  const [error, setError] = useState<string | null>(null);
  const [submittedPhone, setSubmittedPhone] = useState<string | null>(null);

  const avgOrder = computeOrderPrice({
    vehicleType: vehicle,
    distanceMeters: 9000,
  });
  const dailyNet = avgOrder.driverEarningFcfa * ridesPerDay;
  const weeklyNet = dailyNet * 6;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError('Indiquez votre nom et prénom (au moins 2 caractères).');
      return;
    }

    if (!isValidCiPhone(phone)) {
      setError('Saisissez un numéro ivoirien valide à 10 chiffres (ex. 07 01 02 03 04).');
      return;
    }

    const normalized = normalizeCiPhone(phone);
    setSubmittedPhone(formatCiPhone(normalized));
  }

  const whatsappDirectUrl = submittedPhone
    ? `https://wa.me/2250700000000?text=${encodeURIComponent(
        `Bonjour Nomax, je m'appelle ${fullName.trim()} (${submittedPhone}), je roule en ${VEHICLE_META[vehicle].label} sur ${commune} et je souhaite activer mon compte livreur.`,
      )}`
    : SITE_LINKS.whatsappDriverUrl;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card variant="elevated" padding="lg" className="border-ink-200 bg-ink-950 text-white">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500/20 text-brand-400">
            <Wallet className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-xl font-extrabold">Simulateur de gains nets</h2>
            <p className="text-sm text-ink-300">Commission déjà déduite, retrait Wave chaque jour</p>
          </div>
        </div>

        <div className="mt-6 space-y-5">
          <div>
            <div className="mb-2 flex items-center justify-between text-sm">
              <label htmlFor="rides-range" className="font-semibold text-ink-200">
                Courses par jour
              </label>
              <span className="font-mono text-base font-bold text-brand-400">
                {ridesPerDay} courses / jour
              </span>
            </div>
            <input
              id="rides-range"
              type="range"
              min={5}
              max={25}
              step={1}
              value={ridesPerDay}
              onChange={(event) => setRidesPerDay(Number(event.target.value))}
              className="h-2.5 w-full cursor-pointer accent-brand-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-white/10 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-300">
                Gain net / jour
              </p>
              <p className="mt-1 font-mono text-2xl font-extrabold text-white">
                {formatFcfa(dailyNet)}
              </p>
            </div>
            <div className="rounded-xl bg-brand-500/20 p-4 ring-1 ring-brand-500/40">
              <p className="text-xs font-semibold uppercase tracking-wide text-brand-200">
                Semaine (6 jours)
              </p>
              <p className="mt-1 font-mono text-2xl font-extrabold text-brand-300">
                {formatFcfa(weeklyNet)}
              </p>
            </div>
          </div>

          <p className="text-xs text-ink-400">
            Estimation basée sur une course moyenne de 9 km en {VEHICLE_META[vehicle].label} (gain
            net {formatFcfa(avgOrder.driverEarningFcfa)}/course, hors pourboires et bonus 100 %
            reversés au livreur).
          </p>
        </div>
      </Card>

      <Card variant="elevated" padding="lg" className="border-ink-200 bg-white">
        <h2 className="text-xl font-extrabold text-ink-950">Pré-inscription livreur</h2>
        <p className="mt-1 text-sm text-ink-600">
          Laissez vos coordonnées ou démarrez directement votre dossier dans Nomax Livreur.
        </p>

        {submittedPhone ? (
          <div className="mt-6 space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
              <div>
                <p className="font-bold text-emerald-950">Demande prête pour {fullName}</p>
                <p className="mt-1 text-sm text-emerald-900">
                  Téléphone validé : <span className="font-mono font-bold">{submittedPhone}</span> ·{' '}
                  {VEHICLE_META[vehicle].label} · {commune}
                </p>
              </div>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <a
                href={SITE_LINKS.driverAppUrl}
                className="inline-flex min-h-[56px] flex-1 items-center justify-center rounded-xl bg-brand-500 px-4 py-3 text-sm font-bold text-white transition hover:bg-brand-600"
              >
                Ouvrir Nomax Livreur
              </a>
              <a
                href={whatsappDirectUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-xl border border-emerald-600 bg-white px-4 py-3 text-sm font-bold text-emerald-700 transition hover:bg-emerald-50"
              >
                <MessageCircle className="h-4 w-4" />
                Envoyer sur WhatsApp
              </a>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
            <div>
              <label htmlFor="driver-name" className="mb-1.5 block text-sm font-semibold text-ink-800">
                Nom et prénom
              </label>
              <input
                id="driver-name"
                type="text"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Ex. Konan Kouadio"
                className="min-h-[52px] w-full rounded-xl border border-ink-200 px-4 text-base text-ink-950 focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="driver-phone" className="mb-1.5 block text-sm font-semibold text-ink-800">
                Téléphone (+225)
              </label>
              <input
                id="driver-phone"
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="07 01 02 03 04"
                className="min-h-[52px] w-full rounded-xl border border-ink-200 px-4 font-mono text-base text-ink-950 focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="driver-vehicle"
                  className="mb-1.5 block text-sm font-semibold text-ink-800"
                >
                  Votre véhicule
                </label>
                <select
                  id="driver-vehicle"
                  value={vehicle}
                  onChange={(event) => setVehicle(event.target.value as FixedPriceVehicleType)}
                  className="min-h-[52px] w-full rounded-xl border border-ink-200 bg-white px-3.5 text-base text-ink-950 focus:border-brand-500 focus:outline-none"
                >
                  {DRIVER_VEHICLES.map((type) => (
                    <option key={type} value={type}>
                      {VEHICLE_META[type].label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="driver-commune"
                  className="mb-1.5 block text-sm font-semibold text-ink-800"
                >
                  Commune principale
                </label>
                <select
                  id="driver-commune"
                  value={commune}
                  onChange={(event) => setCommune(event.target.value)}
                  className="min-h-[52px] w-full rounded-xl border border-ink-200 bg-white px-3.5 text-base text-ink-950 focus:border-brand-500 focus:outline-none"
                >
                  {COMMUNES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {error && (
              <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="min-h-[56px] w-full rounded-xl bg-brand-500 px-6 py-3 text-base font-bold text-white shadow-warm transition hover:bg-brand-600"
            >
              Valider ma pré-inscription
            </button>
          </form>
        )}
      </Card>
    </div>
  );
}
