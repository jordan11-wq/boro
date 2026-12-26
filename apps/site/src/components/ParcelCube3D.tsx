'use client';

import type { CSSProperties } from 'react';

interface ParcelCube3DProps {
  size?: number;
  floatDelaySec?: number;
  spinDelaySec?: number;
  className?: string;
  paused?: boolean;
}

/**
 * 4. Colis Nomax en 3D CSS pur :
 * - 3 couches indépendantes (perspective 900 px → flottement 6,5 s → rotation 18 s)
 * - 6 faces, bande adhésive dégradée, logo Nomax sur les 4 côtés, ombre synchronisée.
 */
export function ParcelCube3D({
  size = 64,
  floatDelaySec = -1.8,
  spinDelaySec = -4.2,
  className = '',
  paused = false,
}: ParcelCube3DProps) {
  const sizeStyle = { '--cube-size': `${size}px` } as CSSProperties;

  return (
    <div
      aria-hidden="true"
      className={`parcel-3d-stage ${paused ? 'is-paused-anim' : ''} ${className}`}
      style={sizeStyle}
    >
      <div
        className="parcel-3d-floater"
        style={{ animationDelay: `${floatDelaySec}s` }}
      >
        <div
          className="parcel-3d-cube"
          style={{ animationDelay: `${spinDelaySec}s` }}
        >
          <div className="parcel-3d-face parcel-face-front">
            <span className="relative z-10 rounded bg-[#1B1512]/80 px-1.5 py-0.5 font-mono text-[9px] font-extrabold tracking-widest text-white">
              NOMAX
            </span>
          </div>
          <div className="parcel-3d-face parcel-face-back">
            <span className="relative z-10 rounded bg-[#1B1512]/80 px-1.5 py-0.5 font-mono text-[9px] font-extrabold tracking-widest text-white">
              NOMAX
            </span>
          </div>
          <div className="parcel-3d-face parcel-face-right">
            <span className="relative z-10 rounded bg-[#1B1512]/80 px-1.5 py-0.5 font-mono text-[9px] font-extrabold tracking-widest text-white">
              NOMAX
            </span>
          </div>
          <div className="parcel-3d-face parcel-face-left">
            <span className="relative z-10 rounded bg-[#1B1512]/80 px-1.5 py-0.5 font-mono text-[9px] font-extrabold tracking-widest text-white">
              NOMAX
            </span>
          </div>
          <div className="parcel-3d-face parcel-face-top" />
          <div className="parcel-3d-face parcel-face-bottom" />
        </div>
      </div>
      <div
        className="parcel-3d-shadow"
        style={{ animationDelay: `${floatDelaySec}s` }}
      />
    </div>
  );
}
