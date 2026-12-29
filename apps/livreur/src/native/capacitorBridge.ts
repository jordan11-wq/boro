'use client';

import type { BackgroundGeolocationPlugin } from '@capacitor-community/background-geolocation';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Capacitor, registerPlugin } from '@capacitor/core';
import type { FirebaseMessagingPlugin } from '@capacitor-firebase/messaging';
import { Preferences } from '@capacitor/preferences';

export interface UrgentChannelStatus {
  channelId: string;
  sdkInt: number;
  ignoringBatteryOptimizations: boolean;
  canUseFullScreenIntent: boolean;
}

export interface FullScreenOfferPlugin {
  ensureUrgentChannel(): Promise<UrgentChannelStatus>;
  showIncomingOffer(options: {
    offerId: string;
    title: string;
    body: string;
    delaySeconds?: number;
  }): Promise<{ scheduled: boolean; offerId: string; delaySeconds: number }>;
  cancelIncomingOffer(): Promise<void>;
  openBatteryOptimizationSettings(): Promise<void>;
  openFullScreenIntentSettings(): Promise<void>;
}

const FullScreenOffer = registerPlugin<FullScreenOfferPlugin>('FullScreenOffer');
const BackgroundGeolocation =
  registerPlugin<BackgroundGeolocationPlugin>('BackgroundGeolocation');
const FirebaseMessaging = registerPlugin<FirebaseMessagingPlugin>('FirebaseMessaging');

export interface SpikeLocationPing {
  id: string;
  lat: number;
  lng: number;
  heading?: number | null;
  accuracyMeters: number;
  recordedAt: string;
  source: 'android_bg' | 'web_gps' | 'web_fallback';
}

export function isNativeDriverApp(): boolean {
  return Capacitor.isNativePlatform();
}

export function getDriverPlatform(): string {
  return Capacitor.getPlatform();
}

export async function inspectAndroidUrgentChannel(): Promise<UrgentChannelStatus> {
  if (!Capacitor.isNativePlatform()) {
    return {
      channelId: 'boro_urgent_offers',
      sdkInt: 0,
      ignoringBatteryOptimizations: false,
      canUseFullScreenIntent: false,
    };
  }
  return FullScreenOffer.ensureUrgentChannel();
}

export async function triggerFullScreenOfferAlert(options: {
  offerId: string;
  title: string;
  body: string;
  delaySeconds?: number;
}): Promise<{ scheduled: boolean; mode: 'native' | 'web_sim' }> {
  if (Capacitor.isNativePlatform()) {
    const res = await FullScreenOffer.showIncomingOffer(options);
    return { scheduled: res.scheduled, mode: 'native' };
  }

  // Fallback navigateur pour aperçu rapide hors téléphone Android
  const delayMs = Math.max(0, options.delaySeconds ?? 0) * 1000;
  setTimeout(() => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('boroIncomingOffer', { detail: { offerId: options.offerId } }),
      );
    }
  }, delayMs);

  return { scheduled: true, mode: 'web_sim' };
}

export async function openAndroidBatterySettings(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  await FullScreenOffer.openBatteryOptimizationSettings();
}

export async function openAndroidFullScreenSettings(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  await FullScreenOffer.openFullScreenIntentSettings();
}

export async function startBackgroundGpsWatcher(
  onPing: (ping: SpikeLocationPing) => void,
  onError?: (message: string) => void,
): Promise<() => Promise<void>> {
  if (Capacitor.isNativePlatform()) {
    const watcherId = await BackgroundGeolocation.addWatcher(
      {
        backgroundTitle: 'FastLivrô Livreur est En ligne',
        backgroundMessage:
          'GPS actif en arrière-plan pour recevoir les courses proches à Abidjan.',
        requestPermissions: true,
        stale: false,
        distanceFilter: 10,
      },
      (location, error) => {
        if (error) {
          if (error.code === 'NOT_AUTHORIZED') {
            onError?.(
              'Autorisation GPS arrière-plan requise (« Toujours autoriser » dans Android).',
            );
          } else {
            onError?.(error.message || 'Erreur GPS arrière-plan.');
          }
          return;
        }
        if (location) {
          onPing({
            id: `PING-${Date.now()}`,
            lat: location.latitude,
            lng: location.longitude,
            heading: typeof location.bearing === 'number' ? location.bearing : null,
            accuracyMeters: Math.round(location.accuracy ?? 0),
            recordedAt: new Date(location.time ?? Date.now()).toISOString(),
            source: 'android_bg',
          });
        }
      },
    );

    return async () => {
      await BackgroundGeolocation.removeWatcher({ id: watcherId });
    };
  }

  // Mode Web : utilise d'abord le vrai GPS navigateur (HTTPS / localhost), repli propre sinon
  if (
    typeof navigator !== 'undefined' &&
    'geolocation' in navigator &&
    typeof navigator.geolocation.watchPosition === 'function'
  ) {
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        onPing({
          id: `PING-${Date.now()}`,
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
          heading:
            typeof pos.coords.heading === 'number' && !Number.isNaN(pos.coords.heading)
              ? Math.round(pos.coords.heading)
              : null,
          accuracyMeters: Math.round(pos.coords.accuracy ?? 15),
          recordedAt: new Date(pos.timestamp || Date.now()).toISOString(),
          source: 'web_gps',
        });
      },
      (geoErr) => {
        if (geoErr.code === 1) {
          onError?.('Autorisez la localisation GPS dans votre navigateur pour recevoir des courses.');
        }
      },
      { enableHighAccuracy: true, maximumAge: 5_000, timeout: 10_000 },
    );

    return async () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }

  // Repli environnement sans API Geolocation (ex. tests automatisés)
  const emitFallbackPing = () => {
    const jitter = () => (Math.random() - 0.5) * 0.002;
    onPing({
      id: `PING-${Date.now()}`,
      lat: Number((5.3018 + jitter()).toFixed(6)),
      lng: Number((-3.9962 + jitter()).toFixed(6)),
      heading: null,
      accuracyMeters: 15,
      recordedAt: new Date().toISOString(),
      source: 'web_fallback',
    });
  };

  emitFallbackPing();
  const intervalId = setInterval(emitFallbackPing, 10_000);
  return async () => {
    clearInterval(intervalId);
  };
}

export async function registerDriverFcmToken(): Promise<{
  token: string | null;
  status: string;
}> {
  if (!Capacitor.isNativePlatform()) {
    return {
      token: null,
      status: 'Disponible uniquement sur Android après ajout de google-services.json',
    };
  }

  const perm = await FirebaseMessaging.requestPermissions();
  if (perm.receive !== 'granted') {
    return { token: null, status: 'Permission notifications refusée par Android.' };
  }

  const { token } = await FirebaseMessaging.getToken();
  await Preferences.set({ key: 'boro_fcm_token', value: token });
  return { token, status: 'Token FCM actif' };
}

/**
 * Capture selfie / preuve caméra directe (galerie strictement interdite pour l'inscription livreur).
 */
export async function captureLiveDriverCameraPhoto(): Promise<string | null> {
  const photo = await Camera.getPhoto({
    quality: 70,
    width: 1024,
    resultType: CameraResultType.DataUrl,
    source: CameraSource.Camera,
    allowEditing: false,
  });
  return photo.dataUrl ?? null;
}
