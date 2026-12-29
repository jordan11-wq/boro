'use client';

import { useEffect, useRef } from 'react';

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface LandDot extends Vec3 {
  lat: number;
  lon: number;
}

interface PinNode extends Vec3 {
  role: 'A' | 'B';
  lat: number;
  lon: number;
}

interface ArcConnection {
  aIdx: number;
  bIdx: number;
  age: number; // 0..11s
  duration: number; // 11s
}

// Polygones simplifiés de continents (lon, lat en degrés)
const CONTINENT_POLYGONS: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
  // Afrique (détaillée pour mettre en valeur l'Afrique de l'Ouest & Côte d'Ivoire)
  [
    [-17, 15], [-16, 21], [-10, 31], [-5, 36], [10, 37], [25, 32], [33, 31],
    [42, 12], [51, 11], [41, -2], [40, -15], [33, -26], [28, -33], [18, -34],
    [14, -22], [12, -6], [9, 4], [2, 6], [-4, 5], [-8, 4.5], [-15, 11],
  ],
  // Madagascar
  [[44, -25], [49, -13], [50, -16], [47, -25]],
  // Europe
  [
    [-9, 37], [-9, 43], [-2, 43], [-5, 48], [2, 51], [8, 54], [10, 58],
    [20, 69], [32, 70], [42, 66], [40, 48], [28, 41], [22, 37], [16, 40],
    [12, 44], [5, 43], [-1, 37],
  ],
  // Îles Britanniques
  [[-6, 50], [-6, 58], [1, 58], [2, 51]],
  // Moyen-Orient & Asie
  [
    [35, 36], [44, 42], [54, 46], [66, 68], [104, 73], [142, 70], [170, 65],
    [160, 55], [140, 52], [130, 42], [122, 37], [122, 24], [108, 20],
    [104, 2], [98, 15], [90, 22], [78, 8], [72, 20], [66, 25], [56, 26],
    [59, 22], [52, 16], [44, 13], [35, 29],
  ],
  // Japon
  [[130, 31], [141, 44], [145, 43], [136, 34]],
  // Indonésie / Nouvelle-Guinée
  [[96, 5], [116, -8], [138, -5], [149, -10], [134, -1], [110, -2]],
  // Australie
  [
    [114, -22], [130, -12], [143, -11], [153, -26], [150, -37],
    [136, -35], [115, -34],
  ],
  // Amérique du Nord
  [
    [-166, 65], [-140, 70], [-95, 70], [-62, 60], [-55, 47], [-70, 42],
    [-81, 25], [-90, 21], [-84, 10], [-78, 8], [-92, 14], [-105, 20],
    [-117, 32], [-125, 49], [-145, 60],
  ],
  // Groenland
  [[-52, 60], [-22, 70], [-20, 82], [-58, 81], [-58, 68]],
  // Amérique du Sud
  [
    [-78, 9], [-62, 10], [-50, 1], [-35, -6], [-40, -22], [-54, -34],
    [-68, -55], [-74, -46], [-71, -18], [-81, -4],
  ],
];

function pointInPolygon(
  lon: number,
  lat: number,
  poly: ReadonlyArray<readonly [number, number]>,
): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i]![0];
    const yi = poly[i]![1];
    const xj = poly[j]![0];
    const yj = poly[j]![1];
    const intersect =
      yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function isLand(lon: number, lat: number): boolean {
  for (let i = 0; i < CONTINENT_POLYGONS.length; i += 1) {
    if (pointInPolygon(lon, lat, CONTINENT_POLYGONS[i]!)) return true;
  }
  return false;
}

function latLonToVec3(latDeg: number, lonDeg: number): Vec3 {
  const lat = (latDeg * Math.PI) / 180;
  const lon = (lonDeg * Math.PI) / 180;
  return {
    x: Math.cos(lat) * Math.sin(lon),
    y: -Math.sin(lat),
    z: Math.cos(lat) * Math.cos(lon),
  };
}

function buildFibonacciLandDots(totalSamples = 8000): LandDot[] {
  const dots: LandDot[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < totalSamples; i += 1) {
    const y = 1 - (i / (totalSamples - 1)) * 2;
    const radius = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    const x = Math.cos(theta) * radius;
    const z = Math.sin(theta) * radius;
    const lat = Math.asin(Math.max(-1, Math.min(1, y))) * (180 / Math.PI);
    const lon = Math.atan2(x, z) * (180 / Math.PI);
    if (isLand(lon, lat)) {
      dots.push({ x, y: -y, z, lat, lon });
    }
  }
  return dots;
}

// 36 pastilles sur terre bien réparties (18 Rôle A Expéditeurs, 18 Rôle B Livreurs)
// pour garantir en permanence 8 à 10 connexions actives visibles sur l'hémisphère avant.
const PIN_COORDS: ReadonlyArray<{ lat: number; lon: number; role: 'A' | 'B' }> = [
  // Afrique de l'Ouest & Centrale (cœur FastLivrô)
  { lat: 5.36, lon: -4.01, role: 'A' }, // Abidjan
  { lat: 6.82, lon: -5.28, role: 'B' }, // Yamoussoukro
  { lat: 7.69, lon: -5.03, role: 'A' }, // Bouaké
  { lat: 14.69, lon: -17.44, role: 'B' }, // Dakar
  { lat: 12.64, lon: -8.0, role: 'A' }, // Bamako
  { lat: 12.37, lon: -1.52, role: 'B' }, // Ouagadougou
  { lat: 5.6, lon: -0.18, role: 'B' }, // Accra
  { lat: 6.13, lon: 1.22, role: 'A' }, // Lomé
  { lat: 6.37, lon: 2.39, role: 'B' }, // Cotonou
  { lat: 6.52, lon: 3.38, role: 'A' }, // Lagos
  { lat: 4.05, lon: 9.7, role: 'B' }, // Douala
  { lat: -4.44, lon: 15.27, role: 'A' }, // Kinshasa
  // Afrique du Nord, Est & Australe
  { lat: 33.57, lon: -7.59, role: 'A' }, // Casablanca
  { lat: 36.8, lon: 10.18, role: 'B' }, // Tunis
  { lat: 30.04, lon: 31.24, role: 'B' }, // Le Caire
  { lat: -1.29, lon: 36.82, role: 'A' }, // Nairobi
  { lat: -26.2, lon: 28.05, role: 'B' }, // Johannesburg
  { lat: -33.92, lon: 18.42, role: 'A' }, // Le Cap
  // Europe & Méditerranée
  { lat: 48.86, lon: 2.35, role: 'A' }, // Paris
  { lat: 51.5, lon: -0.12, role: 'B' }, // Londres
  { lat: 40.42, lon: -3.7, role: 'B' }, // Madrid
  { lat: 52.52, lon: 13.4, role: 'A' }, // Berlin
  { lat: 41.9, lon: 12.5, role: 'B' }, // Rome
  { lat: 41.01, lon: 28.97, role: 'A' }, // Istanbul
  // Amériques
  { lat: 40.71, lon: -74.0, role: 'A' }, // New York
  { lat: 43.65, lon: -79.38, role: 'B' }, // Toronto
  { lat: 25.76, lon: -80.19, role: 'B' }, // Miami
  { lat: 19.43, lon: -99.13, role: 'A' }, // Mexico
  { lat: 4.71, lon: -74.07, role: 'B' }, // Bogotá
  { lat: -23.55, lon: -46.63, role: 'A' }, // São Paulo
  { lat: -34.6, lon: -58.38, role: 'B' }, // Buenos Aires
  // Moyen-Orient, Asie & Océanie
  { lat: 25.2, lon: 55.27, role: 'A' }, // Dubaï
  { lat: 19.07, lon: 72.88, role: 'B' }, // Mumbai
  { lat: 13.75, lon: 100.5, role: 'A' }, // Bangkok
  { lat: 35.68, lon: 139.65, role: 'B' }, // Tokyo
  { lat: -33.87, lon: 151.21, role: 'A' }, // Sydney
];

function rotatePoint(p: Vec3, cosY: number, sinY: number, cosTilt: number, sinTilt: number): Vec3 {
  const x1 = p.x * cosY + p.z * sinY;
  const z1 = -p.x * sinY + p.z * cosY;
  const y2 = p.y * cosTilt - z1 * sinTilt;
  const z2 = p.y * sinTilt + z1 * cosTilt;
  return { x: x1, y: y2, z: z2 };
}

function slerpVec3(a: Vec3, b: Vec3, t: number, lift: number): Vec3 {
  const dot = Math.max(-0.999, Math.min(0.999, a.x * b.x + a.y * b.y + a.z * b.z));
  const omega = Math.acos(dot);
  const sinO = Math.sin(omega) || 1e-6;
  const s0 = Math.sin((1 - t) * omega) / sinO;
  const s1 = Math.sin(t * omega) / sinO;
  const scale = 1 + Math.sin(Math.PI * t) * lift;
  return {
    x: (a.x * s0 + b.x * s1) * scale,
    y: (a.y * s0 + b.y * s1) * scale,
    z: (a.z * s0 + b.z * s1) * scale,
  };
}

function readThemePalette() {
  const styles = getComputedStyle(document.documentElement);
  return {
    surface: styles.getPropertyValue('--surface').trim() || '#ffffff',
    roleA: styles.getPropertyValue('--role-a').trim() || '#0d7d7c',
    roleB: styles.getPropertyValue('--role-b').trim() || '#f05a28',
    dotRgb: styles.getPropertyValue('--globe-dot').trim() || '100, 116, 139',
    halo: styles.getPropertyValue('--globe-halo').trim() || 'rgba(240, 90, 40, 0.16)',
  };
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
}

/**
 * Globe terrestre connecté en Canvas 2D pur (sans bibliothèque) :
 * - 8 000 points sur sphère de Fibonacci filtrés par continents, 6 lots d'opacité (.14 à .78)
 * - Rotation 1 tour en 220 s, axe incliné 16°, halo radial
 * - 24 pastilles rondes (12 Expéditeurs, 12 Livreurs) + 8 connexions A↔B en cycle de 11 s
 * - Atténuation douce (40 px) sous le texte, arrêt hors écran et onglet caché, destroy() propre.
 */
export function ConnectedGlobe() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const dotsCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fxCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const dotsCanvas = dotsCanvasRef.current;
    const fxCanvas = fxCanvasRef.current;
    if (!container || !dotsCanvas || !fxCanvas) return;

    const dotsCtx = dotsCanvas.getContext('2d');
    const fxCtx = fxCanvas.getContext('2d');
    if (!dotsCtx || !fxCtx) return;

    const landDots = buildFibonacciLandDots(8000);
    const pins: PinNode[] = PIN_COORDS.map((c) => ({
      ...latLonToVec3(c.lat, c.lon),
      role: c.role,
      lat: c.lat,
      lon: c.lon,
    }));

    const roleAIndices = pins.map((p, idx) => (p.role === 'A' ? idx : -1)).filter((i) => i >= 0);
    const roleBIndices = pins.map((p, idx) => (p.role === 'B' ? idx : -1)).filter((i) => i >= 0);
    const candidatePairs: Array<{ a: number; b: number; dist: number }> = [];
    for (const a of roleAIndices) {
      for (const b of roleBIndices) {
        const pa = pins[a]!;
        const pb = pins[b]!;
        const dot = Math.max(-1, Math.min(1, pa.x * pb.x + pa.y * pb.y + pa.z * pb.z));
        const angle = Math.acos(dot);
        if (angle > 0.06 && angle < 1.55) {
          candidatePairs.push({ a, b, dist: angle });
        }
      }
    }
    candidatePairs.sort((p1, p2) => p1.dist - p2.dist);

    let palette = readThemePalette();
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const tiltRad = (16 * Math.PI) / 180;
    const cosTilt = Math.cos(tiltRad);
    const sinTilt = Math.sin(tiltRad);

    let angleY = 0.08;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let frameCount = 0;
    let rafId = 0;
    let lastTs = 0;
    let isVisible = true;
    let isTabVisible = !document.hidden;
    let destroyed = false;

    const connections: ArcConnection[] = [];
    let pairCursor = 0;

    function pickVisiblePair(cosY: number, sinY: number, used: Set<string>): { a: number; b: number } {
      for (let step = 0; step < candidatePairs.length; step += 1) {
        const pair = candidatePairs[(pairCursor + step) % candidatePairs.length]!;
        const key = `${pair.a}-${pair.b}`;
        if (used.has(key)) continue;
        const ra = rotatePoint(pins[pair.a]!, cosY, sinY, cosTilt, sinTilt);
        const rb = rotatePoint(pins[pair.b]!, cosY, sinY, cosTilt, sinTilt);
        if (ra.z > 0.04 && rb.z > 0.04) {
          pairCursor = (pairCursor + step + 1) % candidatePairs.length;
          return { a: pair.a, b: pair.b };
        }
      }
      // Second pass allowing reuse of a visible pair if needed
      for (let step = 0; step < candidatePairs.length; step += 1) {
        const pair = candidatePairs[(pairCursor + step) % candidatePairs.length]!;
        const ra = rotatePoint(pins[pair.a]!, cosY, sinY, cosTilt, sinTilt);
        const rb = rotatePoint(pins[pair.b]!, cosY, sinY, cosTilt, sinTilt);
        if (ra.z > 0 && rb.z > 0) {
          pairCursor = (pairCursor + step + 1) % candidatePairs.length;
          return { a: pair.a, b: pair.b };
        }
      }
      const fallback = candidatePairs[pairCursor % candidatePairs.length] ?? { a: 0, b: 1 };
      pairCursor = (pairCursor + 1) % Math.max(1, candidatePairs.length);
      return { a: fallback.a, b: fallback.b };
    }

    const initCosY = Math.cos(angleY);
    const initSinY = Math.sin(angleY);
    const initUsed = new Set<string>();
    for (let i = 0; i < 10; i += 1) {
      const p = pickVisiblePair(initCosY, initSinY, initUsed);
      initUsed.add(`${p.a}-${p.b}`);
      connections.push({
        aIdx: p.a,
        bIdx: p.b,
        age: (i / 10) * 11,
        duration: 11,
      });
    }

    function resize() {
      if (!container || !dotsCanvas || !fxCanvas) return;
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      const isMobile = width < 768;
      dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.75 : 2);

      dotsCanvas.width = Math.round(width * dpr);
      dotsCanvas.height = Math.round(height * dpr);
      fxCanvas.width = Math.round(width * dpr);
      fxCanvas.height = Math.round(height * dpr);

      dotsCtx?.setTransform(dpr, 0, 0, dpr, 0, 0);
      fxCtx?.setTransform(dpr, 0, 0, dpr, 0, 0);
      frameCount = 0;
    }

    function getTextFadeFactor(x: number, y: number): number {
      if (width >= 1024) {
        const textEdge = width * 0.49;
        if (x <= textEdge - 40) return 1;
        if (x >= textEdge) return 0;
        return (textEdge - x) / 40;
      }
      const textBottom = height * 0.52;
      if (y <= textBottom - 40) return 1;
      if (y >= textBottom) return 0;
      return (textBottom - y) / 40;
    }

    function drawDotsLayer(cx: number, cy: number, radius: number, cosY: number, sinY: number) {
      if (!dotsCtx) return;
      dotsCtx.clearRect(0, 0, width, height);

      // Halo radial doux sur le bord du globe (sans cercle plat autour des téléphones)
      const haloGrad = dotsCtx.createRadialGradient(
        cx,
        cy,
        radius * 0.62,
        cx,
        cy,
        radius * 1.14,
      );
      haloGrad.addColorStop(0, 'transparent');
      haloGrad.addColorStop(0.75, palette.halo);
      haloGrad.addColorStop(1, 'transparent');
      dotsCtx.fillStyle = haloGrad;
      dotsCtx.beginPath();
      dotsCtx.arc(cx, cy, radius * 1.14, 0, Math.PI * 2);
      dotsCtx.fill();

      const buckets: Array<Array<[number, number, number]>> = [[], [], [], [], [], []];
      const opacities = [0.16, 0.28, 0.42, 0.56, 0.7, 0.84];

      for (let i = 0; i < landDots.length; i += 1) {
        const r = rotatePoint(landDots[i]!, cosY, sinY, cosTilt, sinTilt);
        if (r.z <= 0) continue;
        const sx = cx + r.x * radius;
        const sy = cy + r.y * radius;
        const bucketIdx = Math.min(5, Math.floor(r.z * 6));
        const dotR = 1.15 + r.z * 0.9;
        buckets[bucketIdx]!.push([sx, sy, dotR]);
      }

      for (let b = 0; b < 6; b += 1) {
        const list = buckets[b]!;
        if (list.length === 0) continue;
        dotsCtx.fillStyle = `rgba(${palette.dotRgb}, ${opacities[b]})`;
        dotsCtx.beginPath();
        for (let i = 0; i < list.length; i += 1) {
          const item = list[i]!;
          dotsCtx.moveTo(item[0] + item[2], item[1]);
          dotsCtx.arc(item[0], item[1], item[2], 0, Math.PI * 2);
        }
        dotsCtx.fill();
      }

      // Effacement doux sous la zone de texte (transition 40 px)
      dotsCtx.save();
      dotsCtx.globalCompositeOperation = 'destination-out';
      if (width >= 1024) {
        const edge = width * 0.47;
        const mask = dotsCtx.createLinearGradient(edge - 44, 0, edge, 0);
        mask.addColorStop(0, 'rgba(0,0,0,0.68)');
        mask.addColorStop(1, 'rgba(0,0,0,0)');
        dotsCtx.fillStyle = mask;
        dotsCtx.fillRect(0, 0, edge, height);
      } else {
        const bottom = height * 0.48;
        const mask = dotsCtx.createLinearGradient(0, bottom - 44, 0, bottom);
        mask.addColorStop(0, 'rgba(0,0,0,0.68)');
        mask.addColorStop(1, 'rgba(0,0,0,0)');
        dotsCtx.fillStyle = mask;
        dotsCtx.fillRect(0, 0, width, bottom);
      }
      dotsCtx.restore();
    }

    function drawFxLayer(cx: number, cy: number, radius: number, cosY: number, sinY: number) {
      if (!fxCtx) return;
      fxCtx.clearRect(0, 0, width, height);

      for (let c = 0; c < connections.length; c += 1) {
        const conn = connections[c]!;
        const pa = pins[conn.aIdx]!;
        const pb = pins[conn.bIdx]!;
        const ra = rotatePoint(pa, cosY, sinY, cosTilt, sinTilt);
        const rb = rotatePoint(pb, cosY, sinY, cosTilt, sinTilt);
        if (ra.z < -0.1 && rb.z < -0.1) continue;

        const age = conn.age;
        const growPhase = Math.min(1, age / 2.0);
        const fadeAlpha = age > 10.2 ? Math.max(0, 1 - (age - 10.2) / 0.8) : 1;
        const halfProgress = easeOutCubic(growPhase) * 0.5;
        const lift = 0.2;
        const steps = 24;

        const midPt = slerpVec3(pa, pb, 0.5, lift);
        const midRot = rotatePoint(midPt, cosY, sinY, cosTilt, sinTilt);
        const midSx = cx + midRot.x * radius;
        const midSy = cy + midRot.y * radius;
        const lineTextFade = 1 - getTextFadeFactor(midSx, midSy) * 0.52;
        const baseAlpha = fadeAlpha * lineTextFade * 0.96;

        if (baseAlpha > 0.02 && halfProgress > 0.01) {
          fxCtx.lineWidth = 2.15;
          fxCtx.lineCap = 'round';

          fxCtx.strokeStyle = palette.roleA;
          fxCtx.globalAlpha = baseAlpha;
          fxCtx.beginPath();
          let started = false;
          for (let s = 0; s <= steps; s += 1) {
            const t = (s / steps) * halfProgress;
            const pt = rotatePoint(slerpVec3(pa, pb, t, lift), cosY, sinY, cosTilt, sinTilt);
            if (pt.z < -0.05) continue;
            const x = cx + pt.x * radius;
            const y = cy + pt.y * radius;
            if (!started) {
              fxCtx.moveTo(x, y);
              started = true;
            } else {
              fxCtx.lineTo(x, y);
            }
          }
          fxCtx.stroke();

          fxCtx.strokeStyle = palette.roleB;
          fxCtx.beginPath();
          started = false;
          for (let s = 0; s <= steps; s += 1) {
            const t = 1 - (s / steps) * halfProgress;
            const pt = rotatePoint(slerpVec3(pa, pb, t, lift), cosY, sinY, cosTilt, sinTilt);
            if (pt.z < -0.05) continue;
            const x = cx + pt.x * radius;
            const y = cy + pt.y * radius;
            if (!started) {
              fxCtx.moveTo(x, y);
              started = true;
            } else {
              fxCtx.lineTo(x, y);
            }
          }
          fxCtx.stroke();
        }

        // Onde de rencontre bien visible au point de jonction
        if (age >= 2.0 && age <= 3.1 && midRot.z > 0) {
          const waveT = (age - 2.0) / 1.1;
          const waveR = 4 + easeOutCubic(waveT) * 20;
          fxCtx.beginPath();
          fxCtx.arc(midSx, midSy, waveR, 0, Math.PI * 2);
          fxCtx.strokeStyle = palette.roleB;
          fxCtx.lineWidth = 2;
          fxCtx.globalAlpha = (1 - waveT) * lineTextFade * 0.9;
          fxCtx.stroke();
        }

        // Colis lumineux en déplacement aller-retour sur l'arc
        if (age >= 2.8 && age <= 10.2) {
          const travel = (age - 2.8) / 7.4;
          const posT = travel <= 0.5 ? travel * 2 : (1 - travel) * 2;
          const dotPt = rotatePoint(slerpVec3(pa, pb, posT, lift), cosY, sinY, cosTilt, sinTilt);
          if (dotPt.z > 0) {
            const dx = cx + dotPt.x * radius;
            const dy = cy + dotPt.y * radius;
            const dotColor = posT < 0.5 ? palette.roleA : palette.roleB;
            fxCtx.globalAlpha = fadeAlpha * lineTextFade * 0.28;
            fxCtx.fillStyle = dotColor;
            fxCtx.beginPath();
            fxCtx.arc(dx, dy, 7.5, 0, Math.PI * 2);
            fxCtx.fill();

            fxCtx.globalAlpha = fadeAlpha * lineTextFade;
            fxCtx.fillStyle = dotColor;
            fxCtx.beginPath();
            fxCtx.arc(dx, dy, 3.6, 0, Math.PI * 2);
            fxCtx.fill();
          }
        }
      }

      for (let i = 0; i < pins.length; i += 1) {
        const pin = pins[i]!;
        const r = rotatePoint(pin, cosY, sinY, cosTilt, sinTilt);
        if (r.z <= 0.04) continue;
        const sx = cx + r.x * radius;
        const sy = cy + r.y * radius;
        const pinR = 5.2 + r.z * 4.6;
        const textFade = getTextFadeFactor(sx, sy);
        const pinAlpha = (1 - textFade * 0.58) * Math.min(1, r.z * 2.6);
        if (pinAlpha <= 0.05) continue;

        const color = pin.role === 'A' ? palette.roleA : palette.roleB;
        fxCtx.save();
        fxCtx.globalAlpha = pinAlpha;
        fxCtx.fillStyle = palette.surface;
        fxCtx.strokeStyle = color;
        fxCtx.lineWidth = 1.9;
        fxCtx.beginPath();
        fxCtx.arc(sx, sy, pinR, 0, Math.PI * 2);
        fxCtx.fill();
        fxCtx.stroke();

        fxCtx.fillStyle = color;
        const s = pinR * 0.42;
        if (pin.role === 'A') {
          fxCtx.fillRect(sx - s, sy - s, s * 2, s * 2);
        } else {
          fxCtx.beginPath();
          fxCtx.moveTo(sx + s * 1.15, sy);
          fxCtx.lineTo(sx - s * 0.9, sy - s * 0.9);
          fxCtx.lineTo(sx - s * 0.45, sy);
          fxCtx.lineTo(sx - s * 0.9, sy + s * 0.9);
          fxCtx.closePath();
          fxCtx.fill();
        }
        fxCtx.restore();
      }

      fxCtx.globalAlpha = 1;
    }

    function renderFrame(ts: number) {
      if (destroyed) return;
      if (!isVisible || !isTabVisible) {
        rafId = 0;
        return;
      }

      const dt = lastTs ? Math.min(0.1, (ts - lastTs) / 1000) : 0;
      lastTs = ts;

      if (!reducedMotion) {
        angleY += ((Math.PI * 2) / 220) * dt;
      }

      const cosY = Math.cos(angleY);
      const sinY = Math.sin(angleY);

      if (!reducedMotion) {
        const used = new Set<string>(connections.map((c) => `${c.aIdx}-${c.bIdx}`));
        for (let i = 0; i < connections.length; i += 1) {
          const c = connections[i]!;
          c.age += dt;
          const ra = rotatePoint(pins[c.aIdx]!, cosY, sinY, cosTilt, sinTilt);
          const rb = rotatePoint(pins[c.bIdx]!, cosY, sinY, cosTilt, sinTilt);
          const bothHidden = ra.z < -0.05 && rb.z < -0.05;
          if (c.age >= c.duration || bothHidden) {
            used.delete(`${c.aIdx}-${c.bIdx}`);
            const next = pickVisiblePair(cosY, sinY, used);
            used.add(`${next.a}-${next.b}`);
            c.aIdx = next.a;
            c.bIdx = next.b;
            c.age = 0;
          }
        }
      }

      const radius = Math.min(width * 0.42, height * 0.66);
      const cx = width >= 1024 ? width * 0.63 : width * 0.5;
      const cy = width >= 1024 ? height * 0.52 : height * 0.66;

      if (frameCount % 2 === 0) {
        drawDotsLayer(cx, cy, radius, cosY, sinY);
      }
      drawFxLayer(cx, cy, radius, cosY, sinY);
      frameCount += 1;

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    }

    function startLoop() {
      if (destroyed || rafId) return;
      lastTs = 0;
      if (reducedMotion) {
        renderFrame(performance.now());
        return;
      }
      rafId = window.requestAnimationFrame(renderFrame);
    }

    function stopLoop() {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    resize();
    startLoop();

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            resize();
            if (reducedMotion) renderFrame(performance.now());
          })
        : null;
    resizeObserver?.observe(container);

    const intersectionObserver =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              isVisible = Boolean(entries[0]?.isIntersecting);
              if (isVisible && isTabVisible) {
                startLoop();
              } else {
                stopLoop();
              }
            },
            { threshold: 0.02 },
          )
        : null;
    intersectionObserver?.observe(container);

    const onVisibility = () => {
      isTabVisible = !document.hidden;
      if (isTabVisible && isVisible) {
        lastTs = 0;
        startLoop();
      } else {
        stopLoop();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    const themeObserver = new MutationObserver(() => {
      palette = readThemePalette();
      frameCount = 0;
      if (reducedMotion) {
        renderFrame(performance.now());
      }
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    return () => {
      destroyed = true;
      stopLoop();
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      themeObserver.disconnect();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <canvas ref={dotsCanvasRef} className="absolute inset-0 h-full w-full" />
      <canvas ref={fxCanvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
