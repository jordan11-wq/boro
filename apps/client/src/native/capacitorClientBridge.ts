'use client';

import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import { Preferences } from '@capacitor/preferences';

export interface ClientPosition {
  lat: number;
  lng: number;
  accuracyMeters: number;
}

export function isNativeClientApp(): boolean {
  return Capacitor.isNativePlatform();
}

export function getClientPlatform(): string {
  return Capacitor.getPlatform();
}

export async function getCurrentClientPosition(): Promise<ClientPosition> {
  if (Capacitor.isNativePlatform()) {
    await Geolocation.requestPermissions();
    const pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 10000 });
    return {
      lat: pos.coords.latitude,
      lng: pos.coords.longitude,
      accuracyMeters: Math.round(pos.coords.accuracy),
    };
  }

  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      resolve({ lat: 5.3018, lng: -3.9962, accuracyMeters: 25 });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracyMeters: Math.round(pos.coords.accuracy),
        }),
      () => reject(new Error('Impossible de lire votre position GPS.')),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  });
}

export async function captureParcelPhotoDataUrl(): Promise<string | null> {
  const photo = await Camera.getPhoto({
    quality: 75,
    width: 1024,
    resultType: CameraResultType.DataUrl,
    source: CameraSource.Prompt,
    allowEditing: false,
  });
  return photo.dataUrl ?? null;
}

export async function saveClientPreference(key: string, value: string): Promise<void> {
  await Preferences.set({ key, value });
}

export async function readClientPreference(key: string): Promise<string | null> {
  const { value } = await Preferences.get({ key });
  return value;
}
