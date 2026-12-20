'use client';

import { Crosshair } from 'lucide-react';

import { MapView, type MapLatLng } from './MapView';

export const ABIDJAN_COMMUNE_COORDS: Record<string, MapLatLng> = {
  Marcory: { lat: 5.3018, lng: -3.9962 },
  Cocody: { lat: 5.3605, lng: -3.9871 },
  Plateau: { lat: 5.3267, lng: -4.0205 },
  Treichville: { lat: 5.2981, lng: -4.0067 },
  Koumassi: { lat: 5.2932, lng: -3.9564 },
  'Port-Bouët': { lat: 5.2544, lng: -3.8922 },
  Yopougon: { lat: 5.3371, lng: -4.0752 },
  Adjamé: { lat: 5.3514, lng: -4.0235 },
  Abobo: { lat: 5.4161, lng: -4.0159 },
  Bingerville: { lat: 5.3558, lng: -3.8944 },
};

export interface MapPinPickerProps {
  value: MapLatLng;
  onChange: (point: MapLatLng) => void;
  zoneLabel?: string;
  heightClassName?: string;
  onLocateMe?: () => void;
  locating?: boolean;
}

/**
 * Sélecteur de point GPS sur carte (Google Maps réel quand `NEXT_PUBLIC_GOOGLE_MAPS_KEY`
 * est renseignée, sinon sélecteur interactif Abidjan).
 */
export function MapPinPicker({
  value,
  onChange,
  zoneLabel = 'Point sélectionné',
  heightClassName = 'h-[320px] lg:h-[calc(100vh-64px)]',
  onLocateMe,
  locating = false,
}: MapPinPickerProps) {
  return (
    <MapView
      pinPickerMode
      selectedPoint={value}
      onPointChange={onChange}
      zoneLabel={zoneLabel}
      heightClassName={heightClassName}
      overlayTop={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <span className="rounded-pill border border-white/80 bg-surface/95 px-3.5 py-1.5 text-xs font-bold text-ink-950 shadow-elevated backdrop-blur tabular-nums">
            GPS : {value.lat.toFixed(5)}, {value.lng.toFixed(5)}
          </span>

          {onLocateMe && (
            <button
              type="button"
              disabled={locating}
              onClick={(e) => {
                e.stopPropagation();
                onLocateMe();
              }}
              className="inline-flex items-center gap-1.5 rounded-pill bg-ink-950 px-3.5 py-1.5 text-xs font-bold text-white shadow-elevated hover:bg-ink-900"
            >
              <Crosshair className="h-3.5 w-3.5 text-brand-400" />
              <span>{locating ? 'Localisation…' : 'Ma position GPS'}</span>
            </button>
          )}
        </div>
      }
    />
  );
}
