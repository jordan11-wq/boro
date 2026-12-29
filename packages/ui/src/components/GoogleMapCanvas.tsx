'use client';

import {
  APIProvider,
  Map,
  Marker,
  useMap,
  useMapsLibrary,
  type MapCameraChangedEvent,
  type MapMouseEvent,
} from '@vis.gl/react-google-maps';
import { Compass, Layers, Minus, Plus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

export interface GoogleMapLatLng {
  lat: number;
  lng: number;
}

export interface GoogleMapFleetMarker {
  id: string;
  label: string;
  point: GoogleMapLatLng;
  isOnline?: boolean;
}

export interface GoogleMapCanvasProps {
  apiKey: string;
  mode: 'route' | 'heatmap' | 'dispatch';
  pickupPoint?: GoogleMapLatLng;
  extraStopPoints?: readonly GoogleMapLatLng[];
  dropoffPoint?: GoogleMapLatLng;
  driverPoint?: GoogleMapLatLng;
  pickupLabel?: string;
  dropoffLabel?: string;
  fleetMarkers?: readonly GoogleMapFleetMarker[];
  selectedPoint?: GoogleMapLatLng;
  pinPickerMode?: boolean;
  showRoute?: boolean;
  showDriver?: boolean;
  showControls?: boolean;
  onPointChange?: (point: GoogleMapLatLng) => void;
}

const ABIDJAN_CENTER: GoogleMapLatLng = { lat: 5.3364, lng: -4.0267 };

function RoutePolylineAndBounds({
  pickupPoint,
  extraStopPoints = [],
  dropoffPoint,
  pinPickerMode,
  showRoute,
}: {
  pickupPoint?: GoogleMapLatLng;
  extraStopPoints?: readonly GoogleMapLatLng[];
  dropoffPoint?: GoogleMapLatLng;
  pinPickerMode?: boolean;
  showRoute?: boolean;
}) {
  const map = useMap();
  const mapsLib = useMapsLibrary('maps');
  const coreLib = useMapsLibrary('core');

  useEffect(() => {
    if (!map || !mapsLib || !coreLib || !showRoute || pinPickerMode || !pickupPoint || !dropoffPoint) {
      return;
    }

    const path = [pickupPoint, ...extraStopPoints, dropoffPoint];
    const polyline = new mapsLib.Polyline({
      path,
      geodesic: true,
      strokeColor: '#F2541B',
      strokeOpacity: 0.92,
      strokeWeight: 4.5,
      map,
    });

    const bounds = new coreLib.LatLngBounds();
    for (const pt of path) {
      bounds.extend(pt);
    }
    map.fitBounds(bounds, 72);

    return () => {
      polyline.setMap(null);
    };
  }, [map, mapsLib, coreLib, pickupPoint, extraStopPoints, dropoffPoint, pinPickerMode, showRoute]);

  return null;
}

function FloatingGoogleControls({
  recenterTarget,
  mapTypeId,
  onToggleMapType,
}: {
  recenterTarget: GoogleMapLatLng;
  mapTypeId: 'roadmap' | 'hybrid';
  onToggleMapType: () => void;
}) {
  const map = useMap();

  const handleZoom = (delta: number) => {
    if (!map) return;
    const current = map.getZoom() ?? 12;
    map.setZoom(Math.min(19, Math.max(10, current + delta)));
  };

  const handleRecenter = () => {
    if (!map) return;
    map.panTo(recenterTarget);
    map.setZoom(13);
  };

  return (
    <div className="absolute bottom-4 right-4 z-10 hidden flex-col gap-2 sm:flex">
      <div className="flex flex-col overflow-hidden rounded-xl border border-surface-border bg-surface shadow-elevated">
        <button
          type="button"
          aria-label="Zoom avant"
          onClick={() => handleZoom(1)}
          className="flex h-9 w-9 items-center justify-center text-ink-700 hover:bg-surface-muted"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Zoom arrière"
          onClick={() => handleZoom(-1)}
          className="flex h-9 w-9 items-center justify-center border-t border-surface-border text-ink-700 hover:bg-surface-muted"
        >
          <Minus className="h-4 w-4" />
        </button>
      </div>
      <div className="flex gap-1.5">
        <button
          type="button"
          aria-label="Calques carte"
          title={mapTypeId === 'roadmap' ? 'Vue satellite' : 'Vue plan'}
          onClick={onToggleMapType}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-surface-border bg-surface text-ink-700 shadow-elevated hover:bg-surface-muted"
        >
          <Layers className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Recentrer sur Abidjan"
          onClick={handleRecenter}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-surface-border bg-surface text-ink-700 shadow-elevated hover:bg-surface-muted"
        >
          <Compass className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export default function GoogleMapCanvas({
  apiKey,
  mode,
  pickupPoint,
  extraStopPoints = [],
  dropoffPoint,
  driverPoint,
  pickupLabel = 'Départ',
  dropoffLabel = 'Arrivée',
  fleetMarkers = [],
  selectedPoint,
  pinPickerMode = false,
  showRoute = true,
  showDriver = true,
  showControls = true,
  onPointChange,
}: GoogleMapCanvasProps) {
  const [mapTypeId, setMapTypeId] = useState<'roadmap' | 'hybrid'>('roadmap');

  const initialCenter = useMemo<GoogleMapLatLng>(() => {
    if (pinPickerMode && selectedPoint) return selectedPoint;
    if (pickupPoint && dropoffPoint) {
      return {
        lat: (pickupPoint.lat + dropoffPoint.lat) / 2,
        lng: (pickupPoint.lng + dropoffPoint.lng) / 2,
      };
    }
    return pickupPoint ?? ABIDJAN_CENTER;
  }, [pinPickerMode, selectedPoint, pickupPoint, dropoffPoint]);

  const computedDriverPoint = useMemo<GoogleMapLatLng | undefined>(() => {
    if (driverPoint) return driverPoint;
    if (pickupPoint && dropoffPoint) {
      return {
        lat: pickupPoint.lat + (dropoffPoint.lat - pickupPoint.lat) * 0.45,
        lng: pickupPoint.lng + (dropoffPoint.lng - pickupPoint.lng) * 0.45,
      };
    }
    return undefined;
  }, [driverPoint, pickupPoint, dropoffPoint]);

  const handleCameraChanged = (ev: MapCameraChangedEvent) => {
    if (!pinPickerMode || !onPointChange) return;
    const center = ev.detail.center;
    if (center) {
      onPointChange({
        lat: Number(center.lat.toFixed(6)),
        lng: Number(center.lng.toFixed(6)),
      });
    }
  };

  const handleMapClick = (ev: MapMouseEvent) => {
    if (!pinPickerMode || !onPointChange || !ev.detail.latLng) return;
    onPointChange({
      lat: Number(ev.detail.latLng.lat.toFixed(6)),
      lng: Number(ev.detail.latLng.lng.toFixed(6)),
    });
  };

  return (
    <APIProvider apiKey={apiKey} language="fr" region="CI">
      <Map
        defaultCenter={initialCenter}
        defaultZoom={pinPickerMode ? 15 : 12}
        mapTypeId={mapTypeId}
        gestureHandling="greedy"
        disableDefaultUI
        clickableIcons={false}
        onCameraChanged={handleCameraChanged}
        onClick={handleMapClick}
        className="h-full w-full"
      >
        <RoutePolylineAndBounds
          pickupPoint={pickupPoint}
          extraStopPoints={extraStopPoints}
          dropoffPoint={dropoffPoint}
          pinPickerMode={pinPickerMode}
          showRoute={showRoute && mode !== 'dispatch'}
        />

        {!pinPickerMode && pickupPoint && (
          <Marker position={pickupPoint} title={`Départ · ${pickupLabel}`} label="A" />
        )}

        {!pinPickerMode &&
          extraStopPoints.map((stopPt, idx) => (
            <Marker
              key={`stop-${idx}`}
              position={stopPt}
              title={`Arrêt intermédiaire #${idx + 1}`}
              label={String(idx + 2)}
            />
          ))}

        {!pinPickerMode && dropoffPoint && (
          <Marker position={dropoffPoint} title={`Arrivée · ${dropoffLabel}`} label="B" />
        )}

        {!pinPickerMode && showDriver && computedDriverPoint && mode === 'route' && (
          <Marker position={computedDriverPoint} title="Livreur FastLivrô en route" label="🛵" />
        )}

        {!pinPickerMode &&
          (mode === 'dispatch' || mode === 'heatmap') &&
          fleetMarkers.map((driver) => (
            <Marker
              key={driver.id}
              position={driver.point}
              title={`${driver.label} (${driver.isOnline ? 'En ligne' : 'Hors ligne'})`}
              label={driver.isOnline ? '●' : '○'}
            />
          ))}

        {showControls && (
          <FloatingGoogleControls
            recenterTarget={initialCenter}
            mapTypeId={mapTypeId}
            onToggleMapType={() =>
              setMapTypeId((prev) => (prev === 'roadmap' ? 'hybrid' : 'roadmap'))
            }
          />
        )}
      </Map>
    </APIProvider>
  );
}
