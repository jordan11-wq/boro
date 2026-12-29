'use client';

import { BigButton, Button, Card, StatusBadge } from '@boro/ui';
import {
  BatteryCharging,
  BellRing,
  CheckCircle2,
  MapPin,
  Radio,
  ShieldAlert,
  Smartphone,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { DriverWebShell } from '@/components/DriverChrome';
import {
  getDriverPlatform,
  inspectAndroidUrgentChannel,
  isNativeDriverApp,
  openAndroidBatterySettings,
  openAndroidFullScreenSettings,
  registerDriverFcmToken,
  startBackgroundGpsWatcher,
  triggerFullScreenOfferAlert,
  type SpikeLocationPing,
  type UrgentChannelStatus,
} from '@/native/capacitorBridge';

const TARGET_DURATION_SECONDS = 15 * 60;

function formatElapsed(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function DriverAndroidSpikePage() {
  const router = useRouter();
  const [platform, setPlatform] = useState('web');
  const [isNative, setIsNative] = useState(false);
  const [channelStatus, setChannelStatus] = useState<UrgentChannelStatus | null>(null);

  const [gpsActive, setGpsActive] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [pings, setPings] = useState<SpikeLocationPing[]>([]);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const [fcmToken, setFcmToken] = useState<string | null>(null);
  const [fcmStatus, setFcmStatus] = useState<string>('Non initialisé');
  const [ringtoneNotice, setRingtoneNotice] = useState<string | null>(null);

  const stopWatcherRef = useRef<(() => Promise<void>) | null>(null);

  useEffect(() => {
    setPlatform(getDriverPlatform());
    setIsNative(isNativeDriverApp());
    void inspectAndroidUrgentChannel().then(setChannelStatus).catch(() => {});
    return () => {
      void stopWatcherRef.current?.();
    };
  }, []);

  useEffect(() => {
    const onIncomingOffer = (ev: Event) => {
      const customEv = ev as CustomEvent<{ offerId?: string }>;
      const offerId = customEv.detail?.offerId ?? 'OFF-SPIKE-01';
      router.push(`/proposition?id=${offerId}`);
    };

    window.addEventListener('boroIncomingOffer', onIncomingOffer);
    return () => {
      window.removeEventListener('boroIncomingOffer', onIncomingOffer);
    };
  }, [router]);

  useEffect(() => {
    if (!gpsActive) return;
    const timer = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [gpsActive]);

  const handleToggleGpsSpike = async () => {
    setGpsError(null);
    if (gpsActive) {
      await stopWatcherRef.current?.();
      stopWatcherRef.current = null;
      setGpsActive(false);
      return;
    }

    setElapsedSeconds(0);
    setPings([]);
    try {
      const stop = await startBackgroundGpsWatcher(
        (ping) => {
          setPings((prev) => [ping, ...prev].slice(0, 50));
        },
        (msg) => setGpsError(msg),
      );
      stopWatcherRef.current = stop;
      setGpsActive(true);
    } catch (err) {
      setGpsError(
        err instanceof Error ? err.message : 'Impossible de démarrer le GPS arrière-plan.',
      );
    }
  };

  const handleTestFullScreenRingtone = async () => {
    setRingtoneNotice(null);
    const res = await triggerFullScreenOfferAlert({
      offerId: 'OFF-SPIKE-01',
      title: 'Nouvelle course FastLivrô · +1 681 FCFA net',
      body: 'Marcory Zone 4 → Cocody Angré · 10 km · 20 s pour accepter',
      delaySeconds: 5,
    });
    setRingtoneNotice(
      res.mode === 'native'
        ? 'Sonnerie programmée dans 5 secondes — verrouillez votre écran Android maintenant !'
        : 'Aperçu Web : bascule vers l’écran de proposition dans 5 secondes (sur Android natif, le téléphone sonne en plein écran verrouillé).',
    );
  };

  const handleRegisterFcm = async () => {
    try {
      const res = await registerDriverFcmToken();
      setFcmToken(res.token);
      setFcmStatus(res.status);
    } catch (err) {
      setFcmStatus(err instanceof Error ? err.message : 'Erreur FCM (vérifiez google-services.json).');
    }
  };

  const goalReached = elapsedSeconds >= TARGET_DURATION_SECONDS && pings.length >= 10;

  return (
    <DriverWebShell
      active="profil"
      requireAuth={false}
      pageTitle="Spike Android · Phase 0.7"
      pageSubtitle="Validation sur vrai téléphone : GPS arrière-plan 15 min écran éteint + sonnerie plein écran verrouillé."
      rightAction={
        <StatusBadge
          label={isNative ? `Android natif (${platform})` : 'Aperçu navigateur Web'}
          tone={isNative ? 'success' : 'warning'}
        />
      }
    >
      <div className="space-y-6">
        {/* Diagnostic permissions & batterie Android */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Card padding="lg" className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-ink-500">Application ID</span>
              <Smartphone className="h-4 w-4 text-brand-500" />
            </div>
            <p className="text-lg font-extrabold text-ink-950">ci.boro.livreur</p>
            <p className="text-xs text-ink-500">
              Canal urgent :{' '}
              <strong className="text-ink-950">
                {channelStatus?.channelId ?? 'boro_urgent_offers'}
              </strong>
            </p>
          </Card>

          <Card padding="lg" className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-ink-500">Économie batterie</span>
              <BatteryCharging className="h-4 w-4 text-brand-500" />
            </div>
            <p className="text-lg font-extrabold text-ink-950">
              {channelStatus?.ignoringBatteryOptimizations ? 'Désactivée (OK)' : 'À désactiver'}
            </p>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void openAndroidBatterySettings()}
            >
              Ouvrir réglages batterie
            </Button>
          </Card>

          <Card padding="lg" className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-ink-500">Plein écran verrouillé</span>
              <BellRing className="h-4 w-4 text-brand-500" />
            </div>
            <p className="text-lg font-extrabold text-ink-950">
              {channelStatus?.canUseFullScreenIntent ? 'Autorisé (OK)' : 'À vérifier (Android 14)'}
            </p>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void openAndroidFullScreenSettings()}
            >
              Autoriser plein écran
            </Button>
          </Card>
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          {/* Test 1 : GPS arrière-plan 15 min écran éteint */}
          <Card variant="elevated" padding="lg" className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-brand-600">
                  Test 1 · Background Geolocation
                </p>
                <h2 className="mt-1 text-lg font-extrabold text-ink-950">
                  GPS écran éteint pendant 15 min
                </h2>
              </div>
              <StatusBadge
                label={gpsActive ? 'Enregistrement actif' : goalReached ? 'Validé' : 'Arrêté'}
                tone={gpsActive ? 'info' : goalReached ? 'success' : 'warning'}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-surface-muted p-4">
                <p className="text-xs font-semibold text-ink-500">Durée écoulée (objectif 15:00)</p>
                <p className="mt-1 text-2xl font-extrabold text-ink-950 tabular-nums">
                  {formatElapsed(elapsedSeconds)}
                </p>
              </div>
              <div className="rounded-2xl bg-surface-muted p-4">
                <p className="text-xs font-semibold text-ink-500">Pings GPS reçus</p>
                <p className="mt-1 text-2xl font-extrabold text-brand-600 tabular-nums">
                  {pings.length}
                </p>
              </div>
            </div>

            {gpsError && (
              <p
                role="alert"
                className="rounded-xl bg-status-danger-bg px-3.5 py-2.5 text-xs font-semibold text-status-danger-fg"
              >
                {gpsError}
              </p>
            )}

            <BigButton
              variant={gpsActive ? 'danger' : 'primary'}
              leftIcon={<Radio className="h-5 w-5" />}
              onClick={() => void handleToggleGpsSpike()}
            >
              {gpsActive ? 'Arrêter le suivi GPS' : 'Démarrer le test GPS arrière-plan'}
            </BigButton>

            <div className="space-y-2 border-t border-surface-border pt-3">
              <p className="text-xs font-bold uppercase tracking-wide text-ink-500">
                Derniers points GPS ({pings.length})
              </p>
              {pings.length === 0 ? (
                <p className="text-xs text-ink-500">
                  Démarrez le test puis verrouillez le téléphone et marchez ou roulez 15 minutes.
                </p>
              ) : (
                <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
                  {pings.slice(0, 15).map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-xl bg-surface-subtle px-3 py-2 text-xs tabular-nums"
                    >
                      <span className="flex items-center gap-1.5 font-semibold text-ink-950">
                        <MapPin className="h-3.5 w-3.5 text-brand-500" />
                        {p.lat.toFixed(5)}, {p.lng.toFixed(5)}
                      </span>
                      <span className="text-ink-500">
                        ±{p.accuracyMeters} m ·{' '}
                        {new Date(p.recordedAt).toLocaleTimeString('fr-CI', {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>

          {/* Test 2 : Sonnerie plein écran téléphone verrouillé + FCM */}
          <Card variant="elevated" padding="lg" className="space-y-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-brand-600">
                Test 2 · Full-Screen Intent &amp; FCM
              </p>
              <h2 className="mt-1 text-lg font-extrabold text-ink-950">
                Sonnerie plein écran téléphone verrouillé
              </h2>
              <p className="mt-1 text-sm text-ink-500">
                Appuyez ci-dessous puis verrouillez immédiatement votre écran Android : le téléphone
                doit sonner fort et ouvrir l&apos;offre en plein écran après 5 secondes.
              </p>
            </div>

            <BigButton
              variant="primary"
              leftIcon={<BellRing className="h-5 w-5" />}
              onClick={() => void handleTestFullScreenRingtone()}
            >
              Tester la sonnerie dans 5 s (verrouiller l&apos;écran)
            </BigButton>

            {ringtoneNotice && (
              <p className="rounded-xl bg-brand-50 px-3.5 py-2.5 text-xs font-bold text-brand-700">
                {ringtoneNotice}
              </p>
            )}

            <div className="space-y-3 border-t border-surface-border pt-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-extrabold text-ink-950">Firebase Cloud Messaging (FCM)</p>
                <Button variant="dark" size="sm" onClick={() => void handleRegisterFcm()}>
                  Récupérer le token FCM
                </Button>
              </div>
              <p className="text-xs text-ink-500">{fcmStatus}</p>
              {fcmToken && (
                <pre className="overflow-x-auto rounded-xl bg-ink-950 p-3 text-[11px] text-emerald-400">
                  {fcmToken}
                </pre>
              )}
            </div>

            <div className="space-y-2 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
              <p className="flex items-center gap-1.5 font-extrabold">
                <ShieldAlert className="h-4 w-4 text-amber-600" />
                <span>Critères Go / No-Go du Spike 0.7 (Tecno / Infinix / Xiaomi)</span>
              </p>
              <ul className="space-y-1 pl-1 font-medium">
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>GPS continue d&apos;enregistrer toutes les 10–30 s écran éteint (15 min).</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>Sonnerie + écran plein écran réveillent le téléphone verrouillé.</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                  <span>
                    Si un constructeur tue le service : plan B = plugin Transistorsoft ou service
                    natif dédié avant d&apos;aller en production.
                  </span>
                </li>
              </ul>
            </div>
          </Card>
        </div>
      </div>
    </DriverWebShell>
  );
}
