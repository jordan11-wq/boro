'use client';

import { Compass, Layers, Minus, Plus } from 'lucide-react';

import { MotoIcon } from './MotoIcon';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';

import type { GoogleMapFleetMarker, GoogleMapLatLng } from './GoogleMapCanvas';

export interface AbidjanTileMapCanvasProps {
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

const TILE_SIZE = 256;
const MIN_ZOOM = 11;
const MAX_ZOOM = 17;
const ABIDJAN_CENTER: GoogleMapLatLng = { lat: 5.3364, lng: -4.0267 };

function clampLat(lat: number): number {
  return Math.min(5.55, Math.max(5.15, lat));
}

function clampLng(lng: number): number {
  return Math.min(-3.75, Math.max(-4.25, lng));
}

function latLngToWorldPx(point: GoogleMapLatLng, zoom: number): { x: number; y: number } {
  const scale = TILE_SIZE * Math.pow(2, zoom);
  const x = ((point.lng + 180) / 360) * scale;
  const sinLat = Math.sin((point.lat * Math.PI) / 180);
  const clampedSin = Math.min(0.9999, Math.max(-0.9999, sinLat));
  const y = (0.5 - Math.log((1 + clampedSin) / (1 - clampedSin)) / (4 * Math.PI)) * scale;
  return { x, y };
}

function worldPxToLatLng(x: number, y: number, zoom: number): GoogleMapLatLng {
  const scale = TILE_SIZE * Math.pow(2, zoom);
  const lng = (x / scale) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * y) / scale;
  const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
  return {
    lat: Number(clampLat(lat).toFixed(6)),
    lng: Number(clampLng(lng).toFixed(6)),
  };
}

function computeFittedView(
  points: readonly GoogleMapLatLng[],
  width: number,
  height: number,
  fallbackZoom: number,
): { center: GoogleMapLatLng; zoom: number } {
  if (points.length === 0) {
    return { center: ABIDJAN_CENTER, zoom: fallbackZoom };
  }
  if (points.length === 1) {
    return { center: points[0]!, zoom: fallbackZoom };
  }

  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;

  for (const pt of points) {
    if (pt.lat < minLat) minLat = pt.lat;
    if (pt.lat > maxLat) maxLat = pt.lat;
    if (pt.lng < minLng) minLng = pt.lng;
    if (pt.lng > maxLng) maxLng = pt.lng;
  }

  const center: GoogleMapLatLng = {
    lat: (minLat + maxLat) / 2,
    lng: (minLng + maxLng) / 2,
  };

  const safeW = Math.max(260, width * 0.62);
  const safeH = Math.max(200, height * 0.58);

  for (let z = 15; z >= MIN_ZOOM; z -= 1) {
    const nw = latLngToWorldPx({ lat: maxLat, lng: minLng }, z);
    const se = latLngToWorldPx({ lat: minLat, lng: maxLng }, z);
    const spanX = Math.abs(se.x - nw.x);
    const spanY = Math.abs(se.y - nw.y);
    if (spanX <= safeW && spanY <= safeH) {
      return { center, zoom: z };
    }
  }

  return { center, zoom: MIN_ZOOM };
}

/**
 * Carte de secours interactive d'Abidjan basée sur OpenStreetMap + Esri World Street / Satellite
 * (utilisée sur les appareils sans WebGL ou en environnement de test ; zéro clé API obligatoire).
 */
const EMPTY_POINTS: readonly GoogleMapLatLng[] = [];
const EMPTY_FLEET: readonly GoogleMapFleetMarker[] = [];

export default function AbidjanTileMapCanvas({
  mode,
  pickupPoint,
  extraStopPoints = EMPTY_POINTS,
  dropoffPoint,
  driverPoint,
  pickupLabel = 'Départ',
  dropoffLabel = 'Arrivée',
  fleetMarkers = EMPTY_FLEET,
  selectedPoint,
  pinPickerMode = false,
  showRoute = true,
  showDriver = true,
  showControls = true,
  onPointChange,
}: AbidjanTileMapCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState<{ width: number; height: number }>({ width: 720, height: 520 });
  const [satelliteStyle, setSatelliteStyle] = useState(false);
  const [tileFallbacks, setTileFallbacks] = useState<Record<string, 1 | 2>>({});

  const routePoints = useMemo<GoogleMapLatLng[]>(() => {
    const pts: GoogleMapLatLng[] = [];
    if (pickupPoint) pts.push(pickupPoint);
    for (const stop of extraStopPoints) {
      pts.push(stop);
    }
    if (dropoffPoint) pts.push(dropoffPoint);
    return pts;
  }, [pickupPoint, extraStopPoints, dropoffPoint]);

  const initialFit = useMemo(() => {
    if (pinPickerMode && selectedPoint) {
      return { center: selectedPoint, zoom: 15 };
    }
    if (mode === 'dispatch' && fleetMarkers.length > 0) {
      return computeFittedView(
        fleetMarkers.map((m) => m.point),
        size.width,
        size.height,
        12,
      );
    }
    return computeFittedView(routePoints, size.width, size.height, 13);
  }, [pinPickerMode, selectedPoint, mode, fleetMarkers, routePoints, size.width, size.height]);

  const [center, setCenter] = useState<GoogleMapLatLng>(initialFit.center);
  const [zoom, setZoom] = useState<number>(initialFit.zoom);
  const [isDragging, setIsDragging] = useState(false);

  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startWorldX: number;
    startWorldY: number;
    moved: boolean;
  } | null>(null);

  // Mesure réelle du conteneur pour projeter exactement les tuiles et marqueurs
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      const w = Math.round(rect.width);
      const h = Math.round(rect.height);
      if (w > 0 && h > 0) {
        setSize((prev) => (prev.width === w && prev.height === h ? prev : { width: w, height: h }));
      }
    };
    updateSize();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateSize);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Recadrage automatique uniquement quand les coordonnées réelles ou la taille changent
  const routeKey = useMemo(
    () =>
      routePoints.map((p) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`).join('|'),
    [routePoints],
  );
  const routePointsRef = useRef(routePoints);
  routePointsRef.current = routePoints;

  useEffect(() => {
    if (pinPickerMode) return;
    const pts = routePointsRef.current;
    if (pts.length >= 2) {
      const next = computeFittedView(pts, size.width, size.height, 13);
      setCenter((prev) =>
        Math.abs(prev.lat - next.center.lat) < 0.0001 &&
        Math.abs(prev.lng - next.center.lng) < 0.0001
          ? prev
          : next.center,
      );
      setZoom((prev) => (prev === next.zoom ? prev : next.zoom));
    } else if (pts.length === 1) {
      const single = pts[0]!;
      setCenter((prev) =>
        Math.abs(prev.lat - single.lat) < 0.0001 && Math.abs(prev.lng - single.lng) < 0.0001
          ? prev
          : single,
      );
      setZoom((prev) => (prev === 14 ? prev : 14));
    }
  }, [pinPickerMode, routeKey, size.width, size.height]);

  // Synchronisation en mode sélection de point si la commune / GPS change depuis le formulaire
  const selectedKey = selectedPoint
    ? `${selectedPoint.lat.toFixed(5)},${selectedPoint.lng.toFixed(5)}`
    : '';
  const selectedPointRef = useRef(selectedPoint);
  selectedPointRef.current = selectedPoint;

  useEffect(() => {
    const pt = selectedPointRef.current;
    if (!pinPickerMode || !pt) return;
    if (dragRef.current) return;
    setCenter((prev) => {
      const dLat = Math.abs(prev.lat - pt.lat);
      const dLng = Math.abs(prev.lng - pt.lng);
      if (dLat < 0.00005 && dLng < 0.00005) return prev;
      return pt;
    });
  }, [pinPickerMode, selectedKey]);

  const centerWorld = useMemo(() => latLngToWorldPx(center, zoom), [center, zoom]);

  const projectToScreen = useCallback(
    (point: GoogleMapLatLng) => {
      const world = latLngToWorldPx(point, zoom);
      return {
        x: world.x - centerWorld.x + size.width / 2,
        y: world.y - centerWorld.y + size.height / 2,
      };
    },
    [zoom, centerWorld.x, centerWorld.y, size.width, size.height],
  );

  const tiles = useMemo(() => {
    const z = Math.round(zoom);
    const maxTile = Math.pow(2, z);
    const topLeftWorldX = centerWorld.x - size.width / 2;
    const topLeftWorldY = centerWorld.y - size.height / 2;

    const minTileX = Math.floor(topLeftWorldX / TILE_SIZE) - 1;
    const maxTileX = Math.floor((topLeftWorldX + size.width) / TILE_SIZE) + 1;
    const minTileY = Math.floor(topLeftWorldY / TILE_SIZE) - 1;
    const maxTileY = Math.floor((topLeftWorldY + size.height) / TILE_SIZE) + 1;

    const list: Array<{
      key: string;
      url: string;
      fallbackUrl: string;
      left: number;
      top: number;
    }> = [];

    for (let tx = minTileX; tx <= maxTileX; tx += 1) {
      for (let ty = minTileY; ty <= maxTileY; ty += 1) {
        if (ty < 0 || ty >= maxTile) continue;
        const wrappedX = ((tx % maxTile) + maxTile) % maxTile;
        const styleKey = satelliteStyle ? 'sat' : 'street';
        const url = satelliteStyle
          ? `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${ty}/${wrappedX}`
          : `https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/${z}/${ty}/${wrappedX}`;
        const fallbackUrl = `https://tile.openstreetmap.org/${z}/${wrappedX}/${ty}.png`;

        list.push({
          key: `${styleKey}-${z}-${tx}-${ty}`,
          url,
          fallbackUrl,
          left: tx * TILE_SIZE - topLeftWorldX,
          top: ty * TILE_SIZE - topLeftWorldY,
        });
      }
    }

    return list;
  }, [zoom, centerWorld.x, centerWorld.y, size.width, size.height, satelliteStyle]);

  const computedDriverPoint = useMemo<GoogleMapLatLng | undefined>(() => {
    if (driverPoint) return driverPoint;
    if (pickupPoint && dropoffPoint) {
      return {
        lat: pickupPoint.lat + (dropoffPoint.lat - pickupPoint.lat) * 0.44,
        lng: pickupPoint.lng + (dropoffPoint.lng - pickupPoint.lng) * 0.44,
      };
    }
    return undefined;
  }, [driverPoint, pickupPoint, dropoffPoint]);

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // jsdom / navigateurs sans setPointerCapture
    }
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startWorldX: centerWorld.x,
      startWorldY: centerWorld.y,
      moved: false,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (Math.hypot(dx, dy) > 4) {
      drag.moved = true;
    }
    if (!drag.moved) return;

    const nextCenter = worldPxToLatLng(drag.startWorldX - dx, drag.startWorldY - dy, zoom);
    setCenter(nextCenter);
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // ignore
    }

    const wasMoved = drag.moved;
    dragRef.current = null;
    setIsDragging(false);

    if (pinPickerMode && onPointChange) {
      if (wasMoved) {
        onPointChange(center);
      } else {
        const rect = event.currentTarget.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const offsetX = event.clientX - rect.left - rect.width / 2;
          const offsetY = event.clientY - rect.top - rect.height / 2;
          const clickedPoint = worldPxToLatLng(
            centerWorld.x + offsetX,
            centerWorld.y + offsetY,
            zoom,
          );
          setCenter(clickedPoint);
          onPointChange(clickedPoint);
        }
      }
    }
  };

  const handleRecenter = () => {
    if (pinPickerMode && selectedPoint) {
      setCenter(selectedPoint);
      setZoom(15);
      return;
    }
    if (routePoints.length >= 2) {
      const fit = computeFittedView(routePoints, size.width, size.height, 13);
      setCenter(fit.center);
      setZoom(fit.zoom);
      return;
    }
    setCenter(ABIDJAN_CENTER);
    setZoom(12);
  };

  const projectedRoute = useMemo(
    () => routePoints.map((pt) => projectToScreen(pt)),
    [routePoints, projectToScreen],
  );

  const routeSvgPath = useMemo(() => {
    if (projectedRoute.length < 2) return '';
    if (projectedRoute.length === 2) {
      const a = projectedRoute[0]!;
      const b = projectedRoute[1]!;
      const midX = (a.x + b.x) / 2;
      const midY = (a.y + b.y) / 2;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const ctrlX = midX - dy * 0.14;
      const ctrlY = midY + dx * 0.14;
      return `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
    }
    return projectedRoute
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(' ');
  }, [projectedRoute]);

  const pickupScreen = pickupPoint ? projectToScreen(pickupPoint) : null;
  const dropoffScreen = dropoffPoint ? projectToScreen(dropoffPoint) : null;
  const driverScreen = computedDriverPoint ? projectToScreen(computedDriverPoint) : null;

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onDoubleClick={() => setZoom((z) => Math.min(MAX_ZOOM, z + 1))}
      style={{ touchAction: 'none' }}
      className={`relative h-full w-full overflow-hidden ${
        satelliteStyle ? 'bg-[#16202A]' : 'bg-[#EAECE8]'
      } ${pinPickerMode ? 'cursor-crosshair' : isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
    >
      {/* Grille de fond subtile visible uniquement le temps du chargement des tuiles ou hors ligne */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage: satelliteStyle
            ? 'radial-gradient(#2E4257 1px, transparent 1px)'
            : 'linear-gradient(to right, #DCE0E5 1px, transparent 1px), linear-gradient(to bottom, #DCE0E5 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />

      {/* Tuiles cartographiques réelles d'Abidjan (OpenStreetMap / Esri Street ou Satellite) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {tiles.map((tile) => {
          const fallbackStage = tileFallbacks[tile.key] ?? 0;
          if (fallbackStage >= 2) return null;
          const src = fallbackStage === 1 ? tile.fallbackUrl : tile.url;
          return (
            <img
              key={tile.key}
              src={src}
              alt=""
              width={TILE_SIZE}
              height={TILE_SIZE}
              draggable={false}
              decoding="async"
              onError={() =>
                setTileFallbacks((prev) => {
                  const next = ((prev[tile.key] ?? 0) + 1) as 1 | 2;
                  return { ...prev, [tile.key]: next };
                })
              }
              style={{
                position: 'absolute',
                left: `${Math.round(tile.left)}px`,
                top: `${Math.round(tile.top)}px`,
                width: `${TILE_SIZE}px`,
                height: `${TILE_SIZE}px`,
                maxWidth: 'none',
              }}
            />
          );
        })}
      </div>

      {/* Tracé SVG exact de la course (départ → arrêts intermédiaires → arrivée) */}
      {showRoute && !pinPickerMode && mode !== 'dispatch' && routeSvgPath && (
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
          width={size.width}
          height={size.height}
        >
          <path
            d={routeSvgPath}
            fill="none"
            stroke="#F2541B"
            strokeOpacity="0.26"
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={routeSvgPath}
            fill="none"
            stroke="#F2541B"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={routeSvgPath}
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.65"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="6 12"
          />
        </svg>
      )}

      {/* Zones chaudes en mode heatmap */}
      {mode === 'heatmap' && !pinPickerMode && (
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
          width={size.width}
          height={size.height}
        >
          <defs>
            <radialGradient id="boroLiveHeat" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#F2541B" stopOpacity="0.45" />
              <stop offset="60%" stopColor="#FF6B2C" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#FF6B2C" stopOpacity="0" />
            </radialGradient>
          </defs>
          {[
            { lat: 5.3018, lng: -3.9962, r: 85 },
            { lat: 5.3468, lng: -4.0695, r: 78 },
            { lat: 5.3605, lng: -3.9871, r: 70 },
          ].map((zone, idx) => {
            const pos = projectToScreen(zone);
            return <circle key={idx} cx={pos.x} cy={pos.y} r={zone.r} fill="url(#boroLiveHeat)" />;
          })}
        </svg>
      )}

      {/* Marqueurs géographiques réels : Départ, Arrêts intermédiaires, Arrivée, Livreur */}
      {!pinPickerMode && mode === 'route' && (
        <>
          {pickupScreen && (
            <div
              className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${pickupScreen.x}px`, top: `${pickupScreen.y}px` }}
            >
              <div className="flex flex-col items-center">
                <span className="mb-1 whitespace-nowrap rounded-xl bg-ink-950/95 px-2.5 py-1 text-[11px] font-bold text-white shadow-elevated backdrop-blur">
                  <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-brand-500" />
                  Départ · {pickupLabel}
                </span>
                <span className="h-4 w-4 rounded-full border-[3px] border-white bg-brand-500 shadow-cta" />
              </div>
            </div>
          )}

          {extraStopPoints.map((stopPt, idx) => {
            const pos = projectToScreen(stopPt);
            return (
              <div
                key={`extra-${idx}`}
                className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${pos.x}px`, top: `${pos.y}px` }}
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-brand-600 font-mono text-[11px] font-extrabold text-white shadow-elevated">
                  {idx + 2}
                </span>
              </div>
            );
          })}

          {dropoffScreen && (
            <div
              className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${dropoffScreen.x}px`, top: `${dropoffScreen.y}px` }}
            >
              <div className="flex flex-col items-center">
                <span className="mb-1 whitespace-nowrap rounded-xl bg-ink-950/95 px-2.5 py-1 text-[11px] font-bold text-white shadow-elevated backdrop-blur">
                  <span className="mr-1.5 inline-block h-2 w-2 rounded-[2px] bg-white" />
                  Arrivée · {dropoffLabel}
                </span>
                <span className="h-4 w-4 rounded-[4px] border-[3px] border-white bg-ink-950 shadow-elevated" />
              </div>
            </div>
          )}

          {showDriver && driverScreen && (
            <div
              className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2 transition-all duration-700 ease-out"
              style={{ left: `${driverScreen.x}px`, top: `${driverScreen.y}px` }}
            >
              <span className="relative flex h-11 w-11 items-center justify-center">
                <span className="absolute inset-0 animate-ping rounded-full bg-brand-500/40" />
                <span className="relative flex h-10 w-10 items-center justify-center rounded-full border-[3px] border-white bg-brand-500 text-white shadow-cta">
                  <MotoIcon className="h-5 w-5" />
                </span>
              </span>
            </div>
          )}
        </>
      )}

      {/* Marqueurs flotte (dispatch / heatmap) */}
      {!pinPickerMode &&
        (mode === 'dispatch' || mode === 'heatmap') &&
        fleetMarkers.map((driver) => {
          const pos = projectToScreen(driver.point);
          return (
            <div
              key={driver.id}
              title={driver.label}
              className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${pos.x}px`, top: `${pos.y}px` }}
            >
              <span
                className={
                  driver.isOnline
                    ? 'flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-brand-500 text-white shadow-cta'
                    : 'flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-ink-950 text-white shadow-elevated'
                }
              >
                <MotoIcon className="h-4 w-4" />
              </span>
            </div>
          );
        })}

      {/* Contrôles carte : Zoom +/-, Calque Plan/Satellite, Recentrage Abidjan */}
      {showControls && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-4 right-4 z-20 flex flex-col items-end gap-2"
        >
          <div className="flex flex-col overflow-hidden rounded-xl border border-surface-border bg-surface/95 shadow-elevated backdrop-blur">
            <button
              type="button"
              aria-label="Zoom avant"
              onClick={() => setZoom((z) => Math.min(MAX_ZOOM, z + 1))}
              className="flex h-9 w-9 items-center justify-center text-ink-700 hover:bg-surface-muted"
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Zoom arrière"
              onClick={() => setZoom((z) => Math.max(MIN_ZOOM, z - 1))}
              className="flex h-9 w-9 items-center justify-center border-t border-surface-border text-ink-700 hover:bg-surface-muted"
            >
              <Minus className="h-4 w-4" />
            </button>
          </div>
          <div className="flex gap-1.5">
            <button
              type="button"
              aria-label="Calques carte"
              title={satelliteStyle ? 'Vue plan Abidjan' : 'Vue satellite'}
              onClick={() => setSatelliteStyle((v) => !v)}
              className={`flex h-9 w-9 items-center justify-center rounded-xl border shadow-elevated ${
                satelliteStyle
                  ? 'border-brand-500 bg-brand-500 text-white'
                  : 'border-surface-border bg-surface/95 text-ink-700 hover:bg-surface-muted'
              }`}
            >
              <Layers className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Recentrer sur Abidjan"
              onClick={handleRecenter}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-surface-border bg-surface/95 text-ink-700 shadow-elevated hover:bg-surface-muted"
            >
              <Compass className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Attribution cartographique discrète */}
      <div className="pointer-events-none absolute bottom-1.5 left-2 z-10 rounded bg-white/75 px-1.5 py-0.5 text-[9px] font-medium text-ink-500 backdrop-blur-sm">
        © OpenStreetMap{satelliteStyle ? ' · Esri Satellite' : ' · Abidjan'}
      </div>
    </div>
  );
}
