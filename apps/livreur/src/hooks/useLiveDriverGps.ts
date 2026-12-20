'use client';

import { useEffect, useRef, useState } from 'react';

import { startBackgroundGpsWatcher, type SpikeLocationPing } from '@/native/capacitorBridge';
import { useDriverData } from '@/providers/DriverProviders';

const PUSH_INTERVAL_MS = 10_000;

/**
 * Diffuse automatiquement la position GPS du livreur vers updateLocation() toutes les 10 s
 * dès qu'il est En ligne (ou en course active), sur Android (arrière-plan) et Web (HTTPS).
 */
export function useLiveDriverGps({
  driverId,
  enabled,
}: {
  driverId: string;
  enabled: boolean;
}) {
  const data = useDriverData();
  const [lastPing, setLastPing] = useState<SpikeLocationPing | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const lastPushAtRef = useRef<number>(0);

  useEffect(() => {
    if (!enabled || !driverId) return;

    let cancelled = false;
    let stopWatcher: (() => Promise<void>) | null = null;

    void startBackgroundGpsWatcher(
      (ping) => {
        if (cancelled) return;
        setLastPing(ping);
        setGpsError(null);

        const now = Date.now();
        if (now - lastPushAtRef.current >= PUSH_INTERVAL_MS) {
          lastPushAtRef.current = now;
          void data.drivers
            .updateLocation(driverId, { lat: ping.lat, lng: ping.lng }, ping.heading ?? undefined)
            .catch(() => {
              // Ignorer une coupure réseau ponctuelle : le prochain ping reprendra dans 10 s
            });
        }
      },
      (message) => {
        if (!cancelled) setGpsError(message);
      },
    ).then((stopper) => {
      if (cancelled) {
        void stopper();
      } else {
        stopWatcher = stopper;
      }
    });

    return () => {
      cancelled = true;
      if (stopWatcher) {
        void stopWatcher();
      }
    };
  }, [data, driverId, enabled]);

  return { lastPing, gpsError };
}
