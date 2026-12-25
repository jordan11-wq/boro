'use client';

import 'maplibre-gl/dist/maplibre-gl.css';

import { Compass, Layers, Minus, Plus } from 'lucide-react';
import {
  AttributionControl,
  LngLatBounds,
  Map as MapLibreMap,
  Marker as MapLibreMarker,
  type GeoJSONSource,
  type MapMouseEvent,
  type StyleSpecification,
} from 'maplibre-gl';
import { useEffect, useMemo, useRef, useState } from 'react';

import type { GoogleMapFleetMarker, GoogleMapLatLng } from './GoogleMapCanvas';

export interface MapLibreMapCanvasProps {
  mode: 'route' | 'heatmap' | 'dispatch';
  mapboxToken?: string | null;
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
  onRouteResolved?: (route: { distanceMeters: number; durationSeconds: number }) => void;
  onFallback?: () => void;
}

const ABIDJAN_CENTER: [number, number] = [-4.0267, 5.3364];
const OPENFREEMAP_LIBERTY_STYLE = 'https://tiles.openfreemap.org/styles/liberty';
const ROUTE_SOURCE_ID = 'boro-route-source';
const ROUTE_GLOW_LAYER_ID = 'boro-route-glow';
const ROUTE_CASING_LAYER_ID = 'boro-route-casing';
const ROUTE_LINE_LAYER_ID = 'boro-route-line';
const HEAT_SOURCE_ID = 'boro-heat-source';
const HEAT_LAYER_ID = 'boro-heat-layer';

interface CachedRoadRoute {
  coords: [number, number][];
  distanceMeters: number;
  durationSeconds: number;
}

const routeGeometryCache = new Map<string, CachedRoadRoute>();

function buildMapboxStyle(token: string): StyleSpecification {
  return {
    version: 8,
    sources: {
      mapboxStreets: {
        type: 'raster',
        tiles: [
          `https://api.mapbox.com/styles/v1/mapbox/streets-v12/tiles/512/{z}/{x}/{y}@2x?access_token=${encodeURIComponent(token)}`,
        ],
        tileSize: 256,
        attribution: '© Mapbox © OpenStreetMap',
      },
    },
    layers: [
      {
        id: 'mapbox-streets',
        type: 'raster',
        source: 'mapboxStreets',
        minzoom: 0,
        maxzoom: 20,
      },
    ],
  };
}

function buildSatelliteStyle(): StyleSpecification {
  return {
    version: 8,
    sources: {
      esriSatellite: {
        type: 'raster',
        tiles: [
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
        attribution: '© Esri · Abidjan',
      },
      esriRoads: {
        type: 'raster',
        tiles: [
          'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
      },
    },
    layers: [
      {
        id: 'esri-satellite-layer',
        type: 'raster',
        source: 'esriSatellite',
        minzoom: 0,
        maxzoom: 19,
      },
      {
        id: 'esri-roads-overlay',
        type: 'raster',
        source: 'esriRoads',
        minzoom: 0,
        maxzoom: 19,
        paint: { 'raster-opacity': 0.72 },
      },
    ],
  };
}

function createPinLabelElement(
  kind: 'pickup' | 'dropoff',
  labelText: string,
): HTMLDivElement {
  const wrapper = document.createElement('div');
  wrapper.style.display = 'flex';
  wrapper.style.flexDirection = 'column';
  wrapper.style.alignItems = 'center';
  wrapper.style.pointerEvents = 'none';
  wrapper.style.userSelect = 'none';

  const pill = document.createElement('div');
  pill.style.display = 'inline-flex';
  pill.style.alignItems = 'center';
  pill.style.gap = '6px';
  pill.style.marginBottom = '4px';
  pill.style.padding = '4px 10px';
  pill.style.borderRadius = '10px';
  pill.style.backgroundColor = 'rgba(14, 14, 16, 0.94)';
  pill.style.color = '#FFFFFF';
  pill.style.fontSize = '11px';
  pill.style.fontWeight = '700';
  pill.style.whiteSpace = 'nowrap';
  pill.style.maxWidth = '210px';
  pill.style.overflow = 'hidden';
  pill.style.textOverflow = 'ellipsis';
  pill.style.boxShadow = '0 6px 18px rgba(14, 14, 16, 0.28)';

  const indicator = document.createElement('span');
  indicator.style.display = 'inline-block';
  indicator.style.width = '8px';
  indicator.style.height = '8px';
  indicator.style.flexShrink = '0';
  indicator.style.backgroundColor = kind === 'pickup' ? '#F2541B' : '#FFFFFF';
  indicator.style.borderRadius = kind === 'pickup' ? '9999px' : '2px';

  const textSpan = document.createElement('span');
  textSpan.textContent = `${kind === 'pickup' ? 'Départ' : 'Arrivée'} · ${labelText}`;
  textSpan.style.overflow = 'hidden';
  textSpan.style.textOverflow = 'ellipsis';

  pill.appendChild(indicator);
  pill.appendChild(textSpan);

  const dot = document.createElement('span');
  dot.style.width = '16px';
  dot.style.height = '16px';
  dot.style.border = '3px solid #FFFFFF';
  dot.style.backgroundColor = kind === 'pickup' ? '#F2541B' : '#0E0E10';
  dot.style.borderRadius = kind === 'pickup' ? '9999px' : '4px';
  dot.style.boxShadow = '0 4px 12px rgba(14, 14, 16, 0.35)';

  wrapper.appendChild(pill);
  wrapper.appendChild(dot);
  return wrapper;
}

function createStopBadgeElement(indexLabel: string): HTMLDivElement {
  const badge = document.createElement('div');
  badge.textContent = indexLabel;
  badge.style.display = 'flex';
  badge.style.alignItems = 'center';
  badge.style.justifyContent = 'center';
  badge.style.width = '24px';
  badge.style.height = '24px';
  badge.style.borderRadius = '9999px';
  badge.style.border = '2px solid #FFFFFF';
  badge.style.backgroundColor = '#D94310';
  badge.style.color = '#FFFFFF';
  badge.style.fontSize = '11px';
  badge.style.fontWeight = '800';
  badge.style.boxShadow = '0 4px 12px rgba(14, 14, 16, 0.28)';
  badge.style.pointerEvents = 'none';
  return badge;
}

function createDriverMarkerElement(isOnline = true, pulsing = true): HTMLDivElement {
  const root = document.createElement('div');
  root.style.position = 'relative';
  root.style.display = 'flex';
  root.style.alignItems = 'center';
  root.style.justifyContent = 'center';
  root.style.width = pulsing ? '42px' : '34px';
  root.style.height = pulsing ? '42px' : '34px';
  root.style.pointerEvents = 'none';

  if (pulsing) {
    const pulse = document.createElement('span');
    pulse.className = 'animate-ping';
    pulse.style.position = 'absolute';
    pulse.style.inset = '0';
    pulse.style.borderRadius = '9999px';
    pulse.style.backgroundColor = 'rgba(242, 84, 27, 0.38)';
    root.appendChild(pulse);
  }

  const circle = document.createElement('span');
  circle.style.position = 'relative';
  circle.style.display = 'flex';
  circle.style.alignItems = 'center';
  circle.style.justifyContent = 'center';
  circle.style.width = pulsing ? '38px' : '32px';
  circle.style.height = pulsing ? '38px' : '32px';
  circle.style.borderRadius = '9999px';
  circle.style.border = '3px solid #FFFFFF';
  circle.style.backgroundColor = isOnline ? '#F2541B' : '#0E0E10';
  circle.style.color = '#FFFFFF';
  circle.style.boxShadow = '0 6px 16px rgba(242, 84, 27, 0.45)';
  circle.innerHTML =
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="7" width="5.5" height="4.5" rx="1"/><path d="M5 11.5h5.5l2.5-2.5h3.5l2 3.5"/><path d="M15 6.5h2.2l1.3 2.5"/><path d="M16.5 9l2 6.5"/><path d="M7.5 15.5h6.5l1.5-3"/><circle cx="6" cy="16.5" r="3"/><circle cx="18.5" cy="16.5" r="3"/></svg>';

  root.appendChild(circle);
  return root;
}

type GeoJsonData = Parameters<GeoJSONSource['setData']>[0];

function buildRouteGeoJson(coords: [number, number][]): GeoJsonData {
  return {
    type: 'FeatureCollection',
    features:
      coords.length >= 2
        ? [
            {
              type: 'Feature',
              properties: {},
              geometry: {
                type: 'LineString',
                coordinates: coords,
              },
            },
          ]
        : [],
  };
}

function buildHeatmapGeoJson(): GeoJsonData {
  return {
    type: 'FeatureCollection',
    features: [
      { type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [-3.9962, 5.3018] } },
      { type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [-4.0695, 5.3468] } },
      { type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [-3.9871, 5.3605] } },
    ],
  };
}

function ensureOverlayLayers(
  map: MapLibreMap,
  coords: [number, number][],
  showRoute: boolean,
  showHeatmap: boolean,
): boolean {
  try {
    if (!map.getStyle()) return false;

    const routeGeoJson = buildRouteGeoJson(showRoute ? coords : []);
    if (!map.getSource(ROUTE_SOURCE_ID)) {
      map.addSource(ROUTE_SOURCE_ID, {
        type: 'geojson',
        data: routeGeoJson,
      });
    } else {
      const src = map.getSource(ROUTE_SOURCE_ID) as GeoJSONSource | undefined;
      src?.setData(routeGeoJson);
    }

    if (!map.getLayer(ROUTE_GLOW_LAYER_ID)) {
      map.addLayer({
        id: ROUTE_GLOW_LAYER_ID,
        type: 'line',
        source: ROUTE_SOURCE_ID,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#F2541B',
          'line-opacity': 0.24,
          'line-width': 15,
        },
      });
    }

    if (!map.getLayer(ROUTE_CASING_LAYER_ID)) {
      map.addLayer({
        id: ROUTE_CASING_LAYER_ID,
        type: 'line',
        source: ROUTE_SOURCE_ID,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#FFFFFF',
          'line-opacity': 0.96,
          'line-width': 9,
        },
      });
    }

    if (!map.getLayer(ROUTE_LINE_LAYER_ID)) {
      map.addLayer({
        id: ROUTE_LINE_LAYER_ID,
        type: 'line',
        source: ROUTE_SOURCE_ID,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#F2541B',
          'line-width': 5.5,
        },
      });
    }

    const heatGeoJson: GeoJsonData = showHeatmap
      ? buildHeatmapGeoJson()
      : { type: 'FeatureCollection', features: [] };

    if (!map.getSource(HEAT_SOURCE_ID)) {
      map.addSource(HEAT_SOURCE_ID, {
        type: 'geojson',
        data: heatGeoJson,
      });
    } else {
      const src = map.getSource(HEAT_SOURCE_ID) as GeoJSONSource | undefined;
      src?.setData(heatGeoJson);
    }

    if (!map.getLayer(HEAT_LAYER_ID)) {
      map.addLayer({
        id: HEAT_LAYER_ID,
        type: 'circle',
        source: HEAT_SOURCE_ID,
        paint: {
          'circle-radius': 64,
          'circle-color': '#F2541B',
          'circle-opacity': 0.28,
          'circle-blur': 0.85,
        },
      });
    }
    return true;
  } catch {
    return false;
  }
}

async function fetchSingleOsrmEndpoint(
  baseUrl: string,
  coordStr: string,
  signal: AbortSignal,
): Promise<CachedRoadRoute | null> {
  const url = `${baseUrl}/${coordStr}?overview=full&geometries=geojson`;
  const timeoutController = new AbortController();
  const onParentAbort = () => timeoutController.abort();
  signal.addEventListener('abort', onParentAbort, { once: true });
  const timeoutId = setTimeout(() => timeoutController.abort(), 6500);

  try {
    const res = await fetch(url, { signal: timeoutController.signal });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      routes?: Array<{
        distance?: number;
        duration?: number;
        geometry?: { coordinates?: [number, number][] };
      }>;
    };
    const route = json.routes?.[0];
    const coords = route?.geometry?.coordinates;
    if (!coords || coords.length < 2) return null;
    return {
      coords,
      distanceMeters: Math.max(500, Math.round(route?.distance ?? 0)),
      durationSeconds: Math.max(180, Math.round(route?.duration ?? 0)),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeoutId);
    signal.removeEventListener('abort', onParentAbort);
  }
}

async function fetchRoadGeometry(
  points: readonly GoogleMapLatLng[],
  signal: AbortSignal,
): Promise<CachedRoadRoute | null> {
  if (points.length < 2) return null;
  const cacheKey = points.map((p) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`).join('|');
  const cached = routeGeometryCache.get(cacheKey);
  if (cached) return cached;

  const coordStr = points.map((p) => `${p.lng.toFixed(5)},${p.lat.toFixed(5)}`).join(';');

  // 1) Serveur OSRM principal ; 2) Miroir OpenStreetMap DE en secours automatique
  const endpoints = [
    'https://router.project-osrm.org/route/v1/driving',
    'https://routing.openstreetmap.de/routed-car/route/v1/driving',
  ];

  for (const base of endpoints) {
    if (signal.aborted) return null;
    const result = await fetchSingleOsrmEndpoint(base, coordStr, signal);
    if (result) {
      routeGeometryCache.set(cacheKey, result);
      return result;
    }
  }
  return null;
}

const EMPTY_POINTS: readonly GoogleMapLatLng[] = [];
const EMPTY_FLEET: readonly GoogleMapFleetMarker[] = [];

/**
 * Carte vectorielle interactive MapLibre GL (moteur Mapbox GL open-source) :
 * - Tuiles vectorielles réelles OpenFreeMap Liberty (ou Mapbox Streets si `NEXT_PUBLIC_MAPBOX_TOKEN`
 *   est renseignée), 60 fps, noms de rues/quartiers d'Abidjan, zéro filigrane.
 * - Tracé routier réel sur les routes d'Abidjan (OSRM) avec repli instantané hors ligne.
 * - Bascule Plan vectoriel / Satellite Esri, zoom fluide, sélecteur de point GPS et flotte temps réel.
 */
export default function MapLibreMapCanvas({
  mode,
  mapboxToken,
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
  onRouteResolved,
  onFallback,
}: MapLibreMapCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<MapLibreMarker[]>([]);
  const driverMarkerRef = useRef<MapLibreMarker | null>(null);
  const programmaticMoveRef = useRef(false);
  const onPointChangeRef = useRef(onPointChange);
  onPointChangeRef.current = onPointChange;
  const onRouteResolvedRef = useRef(onRouteResolved);
  onRouteResolvedRef.current = onRouteResolved;
  const pinPickerModeRef = useRef(pinPickerMode);
  pinPickerModeRef.current = pinPickerMode;
  const onFallbackRef = useRef(onFallback);
  onFallbackRef.current = onFallback;

  const [satelliteStyle, setSatelliteStyle] = useState(false);
  const [mapReady, setMapReady] = useState(false);

  const routePoints = useMemo<GoogleMapLatLng[]>(() => {
    const pts: GoogleMapLatLng[] = [];
    if (pickupPoint) pts.push(pickupPoint);
    for (const stop of extraStopPoints) {
      pts.push(stop);
    }
    if (dropoffPoint) pts.push(dropoffPoint);
    return pts;
  }, [pickupPoint, extraStopPoints, dropoffPoint]);

  const directCoords = useMemo<[number, number][]>(
    () => routePoints.map((p) => [p.lng, p.lat]),
    [routePoints],
  );

  const [roadCoords, setRoadCoords] = useState<[number, number][]>(directCoords);

  const routeKey = useMemo(
    () => routePoints.map((p) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`).join('|'),
    [routePoints],
  );

  const computedDriverPoint = useMemo<GoogleMapLatLng | undefined>(() => {
    if (driverPoint) return driverPoint;
    if (roadCoords.length >= 2) {
      const mid = roadCoords[Math.floor(roadCoords.length * 0.44)];
      if (mid) return { lat: mid[1], lng: mid[0] };
    }
    if (pickupPoint && dropoffPoint) {
      return {
        lat: pickupPoint.lat + (dropoffPoint.lat - pickupPoint.lat) * 0.44,
        lng: pickupPoint.lng + (dropoffPoint.lng - pickupPoint.lng) * 0.44,
      };
    }
    return undefined;
  }, [driverPoint, roadCoords, pickupPoint, dropoffPoint]);

  const initialCenter = useMemo<[number, number]>(() => {
    if (pinPickerMode && selectedPoint) return [selectedPoint.lng, selectedPoint.lat];
    if (pickupPoint && dropoffPoint) {
      return [(pickupPoint.lng + dropoffPoint.lng) / 2, (pickupPoint.lat + dropoffPoint.lat) / 2];
    }
    if (pickupPoint) return [pickupPoint.lng, pickupPoint.lat];
    return ABIDJAN_CENTER;
  }, [pinPickerMode, selectedPoint, pickupPoint, dropoffPoint]);

  const activeStyle = useMemo<string | StyleSpecification>(() => {
    if (satelliteStyle) return buildSatelliteStyle();
    const trimmedToken = mapboxToken?.trim();
    if (trimmedToken && trimmedToken.startsWith('pk.')) {
      return buildMapboxStyle(trimmedToken);
    }
    return OPENFREEMAP_LIBERTY_STYLE;
  }, [satelliteStyle, mapboxToken]);

  const activeStyleKey = satelliteStyle ? 'sat' : mapboxToken ? 'mapbox' : 'ofm';
  const activeStyleRef = useRef(activeStyle);
  activeStyleRef.current = activeStyle;
  const activeStyleKeyRef = useRef(activeStyleKey);
  activeStyleKeyRef.current = activeStyleKey;
  const appliedStyleKeyRef = useRef<string>(activeStyleKey);
  const initialCenterRef = useRef(initialCenter);
  const initialZoomRef = useRef(pinPickerMode ? 15 : 12.5);

  // Initialisation du moteur MapLibre GL (WebGL)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    appliedStyleKeyRef.current = activeStyleKeyRef.current;

    let map: MapLibreMap;
    try {
      map = new MapLibreMap({
        container,
        style: activeStyleRef.current,
        center: initialCenterRef.current,
        zoom: initialZoomRef.current,
        minZoom: 8.5,
        maxZoom: 18.5,
        attributionControl: false,
      });
    } catch {
      onFallbackRef.current?.();
      return;
    }

    map.addControl(new AttributionControl({ compact: true }), 'bottom-left');
    mapRef.current = map;

    const handleLoad = () => {
      setMapReady(true);
    };

    const handleMoveEnd = () => {
      if (programmaticMoveRef.current) {
        programmaticMoveRef.current = false;
        return;
      }
      if (!pinPickerModeRef.current || !onPointChangeRef.current) return;
      const c = map.getCenter();
      onPointChangeRef.current({
        lat: Number(c.lat.toFixed(6)),
        lng: Number(c.lng.toFixed(6)),
      });
    };

    const handleClick = (ev: MapMouseEvent) => {
      if (!pinPickerModeRef.current || !onPointChangeRef.current) return;
      const next = {
        lat: Number(ev.lngLat.lat.toFixed(6)),
        lng: Number(ev.lngLat.lng.toFixed(6)),
      };
      programmaticMoveRef.current = true;
      map.easeTo({ center: [next.lng, next.lat], duration: 240 });
      onPointChangeRef.current(next);
    };

    const handleError = (ev: { error?: { message?: string } }) => {
      const msg = ev?.error?.message ?? '';
      if (/worker|webgl|context/i.test(msg)) {
        onFallbackRef.current?.();
      }
    };

    map.on('style.load', handleLoad);
    map.on('load', handleLoad);
    map.on('error', handleError);
    map.on('moveend', handleMoveEnd);
    map.on('click', handleClick);

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            map.resize();
          })
        : null;
    resizeObserver?.observe(container);

    return () => {
      resizeObserver?.disconnect();
      for (const m of markersRef.current) m.remove();
      markersRef.current = [];
      driverMarkerRef.current?.remove();
      driverMarkerRef.current = null;
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, []);

  // Changement dynamique de style (Plan vectoriel ↔ Satellite) — compatible React StrictMode
  useEffect(() => {
    const map = mapRef.current;
    if (!map || appliedStyleKeyRef.current === activeStyleKey) return;
    appliedStyleKeyRef.current = activeStyleKey;
    setMapReady(false);
    map.setStyle(activeStyle);
    map.once('style.load', () => {
      setMapReady(true);
    });
  }, [activeStyle, activeStyleKey]);

  // Récupération du tracé routier réel du Grand Abidjan (OSRM) avec fallback direct immédiat
  useEffect(() => {
    setRoadCoords(directCoords);
    if (!showRoute || pinPickerMode || mode === 'dispatch' || routePoints.length < 2) {
      return;
    }

    const controller = new AbortController();
    void fetchRoadGeometry(routePoints, controller.signal).then((route) => {
      if (!controller.signal.aborted && route && route.coords.length >= 2) {
        setRoadCoords(route.coords);
        if (route.distanceMeters > 0) {
          onRouteResolvedRef.current?.({
            distanceMeters: route.distanceMeters,
            durationSeconds: route.durationSeconds,
          });
        }
      }
    });

    return () => {
      controller.abort();
    };
  }, [routeKey, directCoords, showRoute, pinPickerMode, mode, routePoints]);

  // Mise à jour des couches GeoJSON (itinéraire routier + heatmap) — sans bloquer quand les tuiles chargent
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const shouldShowRoute = showRoute && !pinPickerMode && mode !== 'dispatch';
    const shouldShowHeat = mode === 'heatmap' && !pinPickerMode;

    const applyOverlays = () => {
      ensureOverlayLayers(map, roadCoords, shouldShowRoute, shouldShowHeat);
    };

    if (!ensureOverlayLayers(map, roadCoords, shouldShowRoute, shouldShowHeat)) {
      map.once('styledata', applyOverlays);
      return () => {
        map.off('styledata', applyOverlays);
      };
    }

    // Re-garantir la présence du tracé si le style recharge ses couches
    const onStyleData = () => {
      if (!map.getSource(ROUTE_SOURCE_ID) || !map.getLayer(ROUTE_LINE_LAYER_ID)) {
        applyOverlays();
      }
    };
    map.on('styledata', onStyleData);
    return () => {
      map.off('styledata', onStyleData);
    };
  }, [mapReady, roadCoords, showRoute, pinPickerMode, mode]);

  // Recadrage automatique sur la course ou la flotte
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || pinPickerMode) return;

    if (mode === 'dispatch' && fleetMarkers.length >= 2) {
      const bounds = new LngLatBounds();
      for (const item of fleetMarkers) {
        bounds.extend([item.point.lng, item.point.lat]);
      }
      programmaticMoveRef.current = true;
      map.fitBounds(bounds, {
        padding: { top: 64, bottom: 64, left: 48, right: 48 },
        maxZoom: 14.5,
        duration: 450,
      });
      return;
    }

    if (routePoints.length >= 2) {
      const bounds = new LngLatBounds();
      for (const pt of routePoints) {
        bounds.extend([pt.lng, pt.lat]);
      }
      programmaticMoveRef.current = true;
      map.fitBounds(bounds, {
        padding: { top: 124, bottom: 96, left: 64, right: 64 },
        maxZoom: 15.2,
        duration: 450,
      });
    } else if (routePoints.length === 1) {
      const only = routePoints[0]!;
      programmaticMoveRef.current = true;
      map.easeTo({ center: [only.lng, only.lat], zoom: 14.2, duration: 350 });
    }
  }, [mapReady, pinPickerMode, mode, routeKey, routePoints, fleetMarkers]);

  // Synchronisation externe en mode pinPicker
  const selectedKey = selectedPoint
    ? `${selectedPoint.lat.toFixed(5)},${selectedPoint.lng.toFixed(5)}`
    : '';
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !pinPickerMode || !selectedPoint) return;
    const current = map.getCenter();
    if (
      Math.abs(current.lat - selectedPoint.lat) < 0.00008 &&
      Math.abs(current.lng - selectedPoint.lng) < 0.00008
    ) {
      return;
    }
    programmaticMoveRef.current = true;
    map.easeTo({ center: [selectedPoint.lng, selectedPoint.lat], duration: 280 });
  }, [mapReady, pinPickerMode, selectedKey, selectedPoint]);

  // Marqueurs statiques : Départ, Arrêts intermédiaires, Arrivée, Flotte
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    for (const m of markersRef.current) {
      m.remove();
    }
    markersRef.current = [];

    if (pinPickerMode) return;

    if (mode === 'route' || mode === 'heatmap') {
      if (pickupPoint) {
        const marker = new MapLibreMarker({
          element: createPinLabelElement('pickup', pickupLabel),
          anchor: 'bottom',
        })
          .setLngLat([pickupPoint.lng, pickupPoint.lat])
          .addTo(map);
        markersRef.current.push(marker);
      }

      extraStopPoints.forEach((stopPt, idx) => {
        const marker = new MapLibreMarker({
          element: createStopBadgeElement(String(idx + 2)),
          anchor: 'center',
        })
          .setLngLat([stopPt.lng, stopPt.lat])
          .addTo(map);
        markersRef.current.push(marker);
      });

      if (dropoffPoint) {
        const marker = new MapLibreMarker({
          element: createPinLabelElement('dropoff', dropoffLabel),
          anchor: 'bottom',
        })
          .setLngLat([dropoffPoint.lng, dropoffPoint.lat])
          .addTo(map);
        markersRef.current.push(marker);
      }
    }

    if (mode === 'dispatch' || mode === 'heatmap') {
      for (const driver of fleetMarkers) {
        const el = createDriverMarkerElement(driver.isOnline !== false, false);
        el.title = driver.label;
        const marker = new MapLibreMarker({ element: el, anchor: 'center' })
          .setLngLat([driver.point.lng, driver.point.lat])
          .addTo(map);
        markersRef.current.push(marker);
      }
    }
  }, [
    mapReady,
    pinPickerMode,
    mode,
    pickupPoint,
    extraStopPoints,
    dropoffPoint,
    pickupLabel,
    dropoffLabel,
    fleetMarkers,
  ]);

  // Marqueur livreur animé (mis à jour en douceur sans recréation)
  useEffect(() => {
    const map = mapRef.current;
    if (
      !map ||
      !mapReady ||
      pinPickerMode ||
      (mode !== 'route' && mode !== 'heatmap') ||
      !showDriver ||
      !computedDriverPoint
    ) {
      driverMarkerRef.current?.remove();
      driverMarkerRef.current = null;
      return;
    }

    if (!driverMarkerRef.current) {
      driverMarkerRef.current = new MapLibreMarker({
        element: createDriverMarkerElement(true, true),
        anchor: 'center',
      })
        .setLngLat([computedDriverPoint.lng, computedDriverPoint.lat])
        .addTo(map);
    } else {
      driverMarkerRef.current.setLngLat([computedDriverPoint.lng, computedDriverPoint.lat]);
    }
  }, [mapReady, pinPickerMode, mode, showDriver, computedDriverPoint]);

  const handleZoom = (delta: number) => {
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({ zoom: Math.min(18.5, Math.max(10, map.getZoom() + delta)), duration: 200 });
  };

  const handleRecenter = () => {
    const map = mapRef.current;
    if (!map) return;
    if (pinPickerMode && selectedPoint) {
      programmaticMoveRef.current = true;
      map.easeTo({ center: [selectedPoint.lng, selectedPoint.lat], zoom: 15, duration: 350 });
      return;
    }
    if (routePoints.length >= 2) {
      const bounds = new LngLatBounds();
      for (const pt of routePoints) bounds.extend([pt.lng, pt.lat]);
      programmaticMoveRef.current = true;
      map.fitBounds(bounds, {
        padding: { top: 124, bottom: 96, left: 64, right: 64 },
        maxZoom: 15.2,
        duration: 400,
      });
      return;
    }
    programmaticMoveRef.current = true;
    map.easeTo({ center: ABIDJAN_CENTER, zoom: 12.5, duration: 350 });
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#EAECE8]">
      <div
        ref={containerRef}
        className={`h-full w-full ${pinPickerMode ? 'cursor-crosshair' : 'cursor-grab'}`}
      />

      {showControls && (
        <div className="absolute bottom-4 right-4 z-20 flex flex-col items-end gap-2">
          <div className="flex flex-col overflow-hidden rounded-xl border border-surface-border bg-surface/95 shadow-elevated backdrop-blur">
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
              title={satelliteStyle ? 'Vue plan vectoriel' : 'Vue satellite'}
              onClick={() => setSatelliteStyle((prev) => !prev)}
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
    </div>
  );
}
