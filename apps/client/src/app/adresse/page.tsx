'use client';

import {
  detectAbidjanCommune,
  formatCiPhone,
  normalizeCiPhone,
  reverseGeocodeAbidjan,
  type AbidjanPlaceSuggestion,
} from '@boro/core';
import {
  ABIDJAN_COMMUNE_COORDS,
  BigButton,
  Card,
  MapPinPicker,
  PhoneInput,
  PlaceSearchInput,
  type MapLatLng,
} from '@boro/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Camera, CheckCircle2, Mic } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState, type FormEvent } from 'react';

import { ClientAuthGate, useClientSession } from '@/components/ClientAuthGate';
import { ClientWebShell } from '@/components/ClientChrome';
import { getCurrentClientPosition } from '@/native/capacitorClientBridge';
import { useClientData } from '@/providers/ClientProviders';
import { useOrderDraftStore } from '@/stores/useOrderDraftStore';

const ABIDJAN_COMMUNES = Object.keys(ABIDJAN_COMMUNE_COORDS);

function AddressFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const mode = searchParams.get('pour') ?? 'arrivee';
  const extraIndex = Number(searchParams.get('index') ?? '0');

  const isPickup = mode === 'depart';
  const isExtraStop = mode === 'arret';

  const data = useClientData();
  const queryClient = useQueryClient();
  const { data: session } = useClientSession();
  const clientId = session?.user.id ?? '';

  const pickup = useOrderDraftStore((s) => s.pickup);
  const dropoff = useOrderDraftStore((s) => s.dropoff);
  const extraStops = useOrderDraftStore((s) => s.extraStops);
  const updateStop = useOrderDraftStore((s) => s.updateStop);
  const updateExtraStop = useOrderDraftStore((s) => s.updateExtraStop);

  const stop = isPickup
    ? pickup
    : isExtraStop && extraStops[extraIndex]
      ? extraStops[extraIndex]!
      : dropoff;

  const [commune, setCommune] = useState(stop.commune || 'Cocody');
  const [point, setPoint] = useState<MapLatLng>(stop.point);
  const [locating, setLocating] = useState(false);
  const [landmarkText, setLandmarkText] = useState(stop.landmarkText);
  const [contactName, setContactName] = useState(stop.contactName);
  const [contactPhone, setContactPhone] = useState(
    formatCiPhone(stop.contactPhone).replace('+225 ', ''),
  );
  const [hasLocationPhoto, setHasLocationPhoto] = useState(Boolean(stop.hasLocationPhoto));
  const [hasVoiceNote, setHasVoiceNote] = useState(Boolean(stop.hasVoiceNote));
  const [saveFavorite, setSaveFavorite] = useState(false);
  const [favoriteLabel, setFavoriteLabel] = useState(isPickup ? 'Maison / Boutique' : 'Client régulier');
  const [error, setError] = useState<string | null>(null);

  const saveFavoriteMutation = useMutation({
    mutationFn: (normalizedPhone: string) =>
      data.orders.addSavedAddress({
        ownerId: clientId,
        label: favoriteLabel.trim() || commune,
        commune,
        landmarkText: landmarkText.trim(),
        contactName: contactName.trim(),
        contactPhone: normalizedPhone,
        point,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['saved-addresses', clientId] });
    },
  });

  const handleCommuneChange = (nextCommune: string) => {
    setCommune(nextCommune);
    const communeCoords = ABIDJAN_COMMUNE_COORDS[nextCommune];
    if (communeCoords) {
      setPoint(communeCoords);
    }
  };

  const handleLocateMe = async () => {
    setLocating(true);
    setError(null);
    try {
      const pos = await getCurrentClientPosition();
      const nextPoint = { lat: pos.lat, lng: pos.lng };
      setPoint(nextPoint);
      const resolved = await reverseGeocodeAbidjan(nextPoint);
      setCommune(resolved.commune);
      setLandmarkText(resolved.landmark);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Position GPS indisponible.');
    } finally {
      setLocating(false);
    }
  };

  const handlePlaceSelect = (place: AbidjanPlaceSuggestion) => {
    setCommune(place.commune);
    setPoint(place.point);
    setLandmarkText(place.label);
    setError(null);
  };

  const handleMapPointChange = (nextPoint: MapLatLng) => {
    setPoint(nextPoint);
    setCommune(detectAbidjanCommune(nextPoint));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (landmarkText.trim().length < 3) {
      setError('Veuillez préciser un point de repère clair (au moins 3 caractères).');
      return;
    }
    if (contactName.trim().length < 2) {
      setError('Veuillez saisir le nom du contact sur place.');
      return;
    }

    let normalizedPhone: string;
    try {
      normalizedPhone = normalizeCiPhone(contactPhone);
    } catch {
      setError('Numéro +225 invalide : 10 chiffres requis (ex. 07 08 45 21 90).');
      return;
    }

    const patch = {
      commune,
      landmarkText: landmarkText.trim(),
      contactName: contactName.trim(),
      contactPhone: normalizedPhone,
      point,
      hasLocationPhoto,
      hasVoiceNote,
    };

    if (isExtraStop) {
      updateExtraStop(extraIndex, patch);
    } else {
      updateStop(isPickup ? 'pickup' : 'dropoff', patch);
    }

    if (saveFavorite) {
      await saveFavoriteMutation.mutateAsync(normalizedPhone);
    }

    router.push('/accueil');
  };

  const heading = isPickup
    ? 'Lieu de ramassage'
    : isExtraStop
      ? `Arrêt intermédiaire #${extraIndex + 1}`
      : 'Lieu de livraison';

  return (
    <ClientAuthGate requireAuth redirectTo="/inscription?next=/accueil">
      <ClientWebShell active="accueil" fullBleed>
        <div className="grid min-h-[calc(100vh-64px)] grid-cols-1 lg:grid-cols-[460px_1fr]">
          <form
            onSubmit={handleSubmit}
            className="order-2 flex flex-col justify-between border-r border-surface-border bg-surface p-5 sm:p-6 lg:order-1"
          >
            <div className="space-y-5">
              <div>
                <Link href="/accueil" className="text-xs font-bold text-brand-500 hover:underline">
                  ← Retour à la commande
                </Link>
                <h1 className="mt-2 text-2xl font-extrabold text-ink-950">{heading}</h1>
                <p className="mt-0.5 text-sm text-ink-500">
                  Posez le point sur la carte d&apos;Abidjan et précisez un repère clair pour éviter
                  toute erreur d&apos;adresse.
                </p>
              </div>

              <Card variant="muted" padding="md" className="space-y-4">
                <div className="space-y-1.5">
                  <p className="text-sm font-semibold text-ink-950">Rechercher un lieu à Abidjan</p>
                  <PlaceSearchInput onSelect={handlePlaceSelect} />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="commune" className="block text-sm font-semibold text-ink-950">
                    Commune d&apos;Abidjan
                  </label>
                  <select
                    id="commune"
                    value={commune}
                    onChange={(e) => handleCommuneChange(e.target.value)}
                    className="min-h-[50px] w-full rounded-2xl border border-surface-border bg-surface px-4 text-sm font-semibold text-ink-950 focus:border-brand-500 focus:outline-none"
                  >
                    {ABIDJAN_COMMUNES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="landmark" className="block text-sm font-semibold text-ink-950">
                    Repère précis (pharmacie, carrefour, portail){' '}
                    <span className="text-brand-500">*</span>
                  </label>
                  <textarea
                    id="landmark"
                    rows={2}
                    value={landmarkText}
                    onChange={(e) => setLandmarkText(e.target.value)}
                    placeholder="Ex. En face de la pharmacie, près du carrefour, portail bleu"
                    className="w-full rounded-2xl border border-surface-border bg-surface p-3.5 text-sm text-ink-950 focus:border-brand-500 focus:outline-none"
                  />
                </div>

                {/* Aides Abidjan : photo de la façade ou note vocale pour adresses sans nom de rue */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setHasLocationPhoto((v) => !v)}
                    className={
                      hasLocationPhoto
                        ? 'flex items-center justify-center gap-2 rounded-xl border border-brand-500 bg-brand-50 px-3 py-2.5 text-xs font-bold text-brand-700'
                        : 'flex items-center justify-center gap-2 rounded-xl border border-surface-border bg-surface px-3 py-2.5 text-xs font-semibold text-ink-700 hover:border-brand-300'
                    }
                  >
                    {hasLocationPhoto ? (
                      <CheckCircle2 className="h-4 w-4 text-brand-600" />
                    ) : (
                      <Camera className="h-4 w-4 text-brand-500" />
                    )}
                    <span>{hasLocationPhoto ? 'Photo ajoutée' : 'Photo du lieu'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setHasVoiceNote((v) => !v)}
                    className={
                      hasVoiceNote
                        ? 'flex items-center justify-center gap-2 rounded-xl border border-brand-500 bg-brand-50 px-3 py-2.5 text-xs font-bold text-brand-700'
                        : 'flex items-center justify-center gap-2 rounded-xl border border-surface-border bg-surface px-3 py-2.5 text-xs font-semibold text-ink-700 hover:border-brand-300'
                    }
                  >
                    {hasVoiceNote ? (
                      <CheckCircle2 className="h-4 w-4 text-brand-600" />
                    ) : (
                      <Mic className="h-4 w-4 text-brand-500" />
                    )}
                    <span>{hasVoiceNote ? 'Vocal enregistré (12 s)' : 'Note vocale'}</span>
                  </button>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="contact-name" className="block text-sm font-semibold text-ink-950">
                    {isPickup ? "Nom de l'expéditeur" : 'Nom du contact sur place'}
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    className="min-h-[50px] w-full rounded-2xl border border-surface-border bg-surface px-4 text-sm text-ink-950 focus:border-brand-500 focus:outline-none"
                  />
                </div>

                <PhoneInput
                  id="contact-phone"
                  label="Téléphone sur place"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                />

                <label className="flex items-center gap-3 rounded-2xl bg-surface px-4 py-3 text-sm font-semibold text-ink-950">
                  <input
                    type="checkbox"
                    checked={saveFavorite}
                    onChange={(e) => setSaveFavorite(e.target.checked)}
                    className="h-4 w-4 accent-brand-500"
                  />
                  <span>Enregistrer dans mes adresses favorites</span>
                </label>

                {saveFavorite && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="favorite-label"
                      className="block text-xs font-semibold text-ink-700"
                    >
                      Nom du favori (ex. Maison, Boutique, Entrepôt)
                    </label>
                    <input
                      id="favorite-label"
                      type="text"
                      value={favoriteLabel}
                      onChange={(e) => setFavoriteLabel(e.target.value)}
                      className="min-h-[46px] w-full rounded-2xl border border-surface-border bg-surface px-4 text-sm text-ink-950 focus:border-brand-500 focus:outline-none"
                    />
                  </div>
                )}

                {error && (
                  <p
                    role="alert"
                    className="rounded-xl bg-status-danger-bg px-3.5 py-2.5 text-xs font-semibold text-status-danger-fg"
                  >
                    {error}
                  </p>
                )}
              </Card>
            </div>

            <div className="pt-6">
              <BigButton
                type="submit"
                variant="primary"
                loading={saveFavoriteMutation.isPending}
              >
                Confirmer ce point
              </BigButton>
            </div>
          </form>

          <section className="order-1 lg:order-2">
            <MapPinPicker
              value={point}
              onChange={handleMapPointChange}
              onLocateMe={() => void handleLocateMe()}
              locating={locating}
              zoneLabel={`${commune} · ${heading}`}
              heightClassName="h-[320px] rounded-none border-0 lg:h-[calc(100vh-64px)]"
            />
          </section>
        </div>
      </ClientWebShell>
    </ClientAuthGate>
  );
}

export default function ClientAddressPage() {
  return (
    <Suspense fallback={<div className="p-6 text-center text-sm text-ink-500">Chargement…</div>}>
      <AddressFormContent />
    </Suspense>
  );
}
