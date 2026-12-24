'use client';

import { MapPin } from 'lucide-react';
import { Suspense, lazy, useEffect, useMemo, useState, type ReactNode } from 'react';

import { cn } from '../utils/cn';
import AbidjanTileMapCanvas from './AbidjanTileMapCanvas';
import type { GoogleMapFleetMarker, GoogleMapLatLng } from './GoogleMapCanvas';

export type MapViewMode = 'route' | 'heatmap' | 'dispatch';
export type MapLatLng = GoogleMapLatLng;
export type MapFleetMarker = GoogleMapFleetMarker;

const LazyGoogleMapCanvas = lazy(() => import('./GoogleMapCanvas'));
const LazyMapLibreMapCanvas = lazy(() => import('./MapLibreMapCanvas'));

const DEFAULT_PICKUP_POINT: MapLatLng = { lat: 5.3468, lng: -4.0695 }; // Yopougon Siporex
const DEFAULT_DROPOFF_POINT: MapLatLng = { lat: 5.3536, lng: -4.0229 }; // Adjamé Liberté
const EMPTY_POINTS: readonly MapLatLng[] = [];
const EMPTY_FLEET: readonly MapFleetMarker[] = [];

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent)) return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

export interface MapViewProps {
  mode?: MapViewMode;
  apiKey?: string;
  mapboxToken?: string;
  pickupLabel?: string;
  dropoffLabel?: string;
  pickupPoint?: MapLatLng;
  extraStopPoints?: readonly MapLatLng[];
  dropoffPoint?: MapLatLng;
  driverPoint?: MapLatLng;
  fleetMarkers?: readonly MapFleetMarker[];
  selectedPoint?: MapLatLng;
  onPointChange?: (point: MapLatLng) => void;
  zoneLabel?: string;
  routeBadge?: string;
  trafficBadge?: string;
  showRoute?: boolean;
  showDriver?: boolean;
  showControls?: boolean;
  pinPickerMode?: boolean;
  heightClassName?: string;
  overlayTop?: ReactNode;
  overlayBottom?: ReactNode;
  className?: string;
}

/**
 * Carte interactive Nomax Abidjan :
 * 1. Charge Google Maps (`@vis.gl/react-google-maps`) si `NEXT_PUBLIC_GOOGLE_MAPS_KEY` (ou `apiKey`) est définie.
 * 2. Sinon charge le moteur vectoriel réel MapLibre GL (compatible Mapbox GL, OpenFreeMap Liberty
 *    ou Mapbox Streets via `NEXT_PUBLIC_MAPBOX_TOKEN`, tracé routier réel Abidjan et vue satellite).
 * 3. Repli automatique sur tuiles OpenStreetMap + Esri si WebGL n'est pas disponible.
 */
export function MapView({
  mode = 'route',
  apiKey,
  mapboxToken,
  pickupLabel = 'Yopougon Siporex',
  dropoffLabel = 'Adjamé Liberté',
  pickupPoint,
  extraStopPoints = EMPTY_POINTS,
  dropoffPoint,
  driverPoint,
  fleetMarkers = EMPTY_FLEET,
  selectedPoint,
  onPointChange,
  zoneLabel = 'Abidjan · Lagune Ébrié',
  routeBadge,
  trafficBadge,
  showRoute = true,
  showDriver = true,
  showControls = true,
  pinPickerMode = false,
  heightClassName = 'h-80',
  overlayTop,
  overlayBottom,
  className,
}: MapViewProps) {
  const [useVectorEngine, setUseVectorEngine] = useState(false);

  useEffect(() => {
    if (detectWebGLSupport()) {
      setUseVectorEngine(true);
    }
  }, []);

  const resolvedApiKey = useMemo(() => {
    const candidate =
      apiKey ??
      (typeof process !== 'undefined' ? process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY : undefined);
    const trimmed = candidate?.trim();
    return trimmed && trimmed.length > 10 ? trimmed : null;
  }, [apiKey]);

  const resolvedMapboxToken = useMemo(() => {
    const candidate =
      mapboxToken ??
      (typeof process !== 'undefined' ? process.env.NEXT_PUBLIC_MAPBOX_TOKEN : undefined);
    const trimmed = candidate?.trim();
    return trimmed && trimmed.startsWith('pk.') ? trimmed : null;
  }, [mapboxToken]);

  const effectivePickup =
    pickupPoint ?? (mode === 'route' && showRoute ? DEFAULT_PICKUP_POINT : undefined);
  const effectiveDropoff =
    dropoffPoint ?? (mode === 'route' && showRoute ? DEFAULT_DROPOFF_POINT : undefined);

  return (
    <div
      aria-label={`Carte ${zoneLabel}`}
      className={cn(
        'relative w-full overflow-hidden rounded-card border border-surface-border bg-[#EAECE8] select-none',
        heightClassName,
        className,
      )}
    >
      {resolvedApiKey ? (
        <Suspense
          fallback={
            <div className="flex h-full w-full items-center justify-center bg-[#EEF1F5] text-sm font-semibold text-ink-500">
              Chargement de Google Maps (Abidjan)…
            </div>
          }
        >
          <LazyGoogleMapCanvas
            apiKey={resolvedApiKey}
            mode={mode}
            pickupPoint={effectivePickup}
            extraStopPoints={extraStopPoints}
            dropoffPoint={effectiveDropoff}
            driverPoint={driverPoint}
            pickupLabel={pickupLabel}
            dropoffLabel={dropoffLabel}
            fleetMarkers={fleetMarkers}
            selectedPoint={selectedPoint}
            pinPickerMode={pinPickerMode}
            showRoute={showRoute}
            showDriver={showDriver}
            showControls={showControls && !overlayBottom}
            onPointChange={onPointChange}
          />
        </Suspense>
      ) : useVectorEngine ? (
        <Suspense
          fallback={
            <AbidjanTileMapCanvas
              mode={mode}
              pickupPoint={effectivePickup}
              extraStopPoints={extraStopPoints}
              dropoffPoint={effectiveDropoff}
              driverPoint={driverPoint}
              pickupLabel={pickupLabel}
              dropoffLabel={dropoffLabel}
              fleetMarkers={fleetMarkers}
              selectedPoint={selectedPoint}
              pinPickerMode={pinPickerMode}
              showRoute={showRoute}
              showDriver={showDriver}
              showControls={showControls && !overlayBottom}
              onPointChange={onPointChange}
            />
          }
        >
          <LazyMapLibreMapCanvas
            mode={mode}
            mapboxToken={resolvedMapboxToken}
            pickupPoint={effectivePickup}
            extraStopPoints={extraStopPoints}
            dropoffPoint={effectiveDropoff}
            driverPoint={driverPoint}
            pickupLabel={pickupLabel}
            dropoffLabel={dropoffLabel}
            fleetMarkers={fleetMarkers}
            selectedPoint={selectedPoint}
            pinPickerMode={pinPickerMode}
            showRoute={showRoute}
            showDriver={showDriver}
            showControls={showControls && !overlayBottom}
            onPointChange={onPointChange}
            onFallback={() => setUseVectorEngine(false)}
          />
        </Suspense>
      ) : (
        <AbidjanTileMapCanvas
          mode={mode}
          pickupPoint={effectivePickup}
          extraStopPoints={extraStopPoints}
          dropoffPoint={effectiveDropoff}
          driverPoint={driverPoint}
          pickupLabel={pickupLabel}
          dropoffLabel={dropoffLabel}
          fleetMarkers={fleetMarkers}
          selectedPoint={selectedPoint}
          pinPickerMode={pinPickerMode}
          showRoute={showRoute}
          showDriver={showDriver}
          showControls={showControls && !overlayBottom}
          onPointChange={onPointChange}
        />
      )}

      {/* Pastille supérieure */}
      {routeBadge && !overlayTop && (
        <div className="pointer-events-none absolute inset-x-4 top-4 z-20 flex justify-center">
          <div className="inline-flex items-center gap-2 rounded-pill border border-white/80 bg-surface/95 px-4 py-2 text-xs font-bold text-ink-950 shadow-elevated backdrop-blur sm:text-sm">
            <span className="h-2 w-2 rounded-full bg-status-success-fg" />
            <span>{routeBadge}</span>
          </div>
        </div>
      )}

      {/* Mode sélection de point centré (glisser la carte ou cliquer sur Abidjan) */}
      {pinPickerMode && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center">
          <span className="mb-1.5 whitespace-nowrap rounded-pill bg-ink-950/95 px-3.5 py-1 text-xs font-bold text-white shadow-elevated backdrop-blur">
            Glissez la carte ou cliquez pour poser le point
          </span>
          <span className="flex h-12 w-12 items-center justify-center rounded-full border-4 border-white bg-brand-500 text-white shadow-cta">
            <MapPin className="h-5 w-5" />
          </span>
          <span className="mt-1 h-2 w-2 rounded-full bg-ink-950/40 blur-[1px]" />
        </div>
      )}

      {/* Pastille trafic bas-gauche */}
      {trafficBadge && !overlayBottom && (
        <div className="pointer-events-none absolute bottom-7 left-4 z-20">
          <div className="inline-flex items-center gap-2 rounded-xl border border-white/80 bg-surface/95 px-3.5 py-2 text-xs font-bold text-ink-950 shadow-elevated backdrop-blur">
            <span className="h-2 w-2 rounded-full bg-status-success-fg" />
            <span>{trafficBadge}</span>
          </div>
        </div>
      )}

      {overlayTop && (
        <div className="absolute inset-x-4 top-4 z-30 flex items-start justify-between gap-2">
          {overlayTop}
        </div>
      )}

      {overlayBottom && (
        <div className="absolute inset-x-4 bottom-4 z-30">{overlayBottom}</div>
      )}
    </div>
  );
}
