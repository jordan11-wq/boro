'use client';

import type { CSSProperties } from 'react';

export interface ParcelCube3DProps {
  size?: number;
  floatDelaySec?: number;
  spinDelaySec?: number;
  className?: string;
  paused?: boolean;
}

/**
 * Colis FastLivrô en 3D CSS pur :
 * 3 couches indépendantes (perspective 900 px → flottement 6,5 s → rotation 18 s),
 * 6 faces, ruban adhésif dégradé, logo FastLivrô sur les 4 côtés et ombre synchronisée.
 */
export function ParcelCube3D({
  size = 64,
  floatDelaySec = -1.8,
  spinDelaySec = -4.2,
  className = '',
  paused = false,
}: ParcelCube3DProps) {
  const half = size / 2;
  const playState: CSSProperties['animationPlayState'] = paused ? 'paused' : 'running';

  const baseFace: CSSProperties = {
    position: 'absolute',
    inset: 0,
    backfaceVisibility: 'hidden',
    borderRadius: 5,
    border: '1px solid rgba(58, 30, 12, 0.25)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  };

  const tape: CSSProperties = {
    position: 'absolute',
    left: '50%',
    top: 0,
    bottom: 0,
    width: '24%',
    transform: 'translateX(-50%)',
    background:
      'linear-gradient(180deg, rgba(13,125,124,0.88) 0%, rgba(13,125,124,0.72) 52%, rgba(13,125,124,0.85) 100%)',
  };

  const sideFaces: Array<{ key: string; style: CSSProperties }> = [
    {
      key: 'front',
      style: {
        ...baseFace,
        background: 'linear-gradient(155deg, #E2A368 0%, #CA8246 100%)',
        transform: `rotateY(0deg) translateZ(${half}px)`,
      },
    },
    {
      key: 'back',
      style: {
        ...baseFace,
        background: 'linear-gradient(155deg, #CA8246 0%, #AF6931 100%)',
        transform: `rotateY(180deg) translateZ(${half}px)`,
      },
    },
    {
      key: 'right',
      style: {
        ...baseFace,
        background: 'linear-gradient(155deg, #BB733A 0%, #9B5A28 100%)',
        transform: `rotateY(90deg) translateZ(${half}px)`,
      },
    },
    {
      key: 'left',
      style: {
        ...baseFace,
        background: 'linear-gradient(155deg, #D38D51 0%, #B46F36 100%)',
        transform: `rotateY(-90deg) translateZ(${half}px)`,
      },
    },
  ];

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none relative flex select-none flex-col items-center ${className}`}
      style={{ perspective: '900px' }}
    >
      <div
        className="parcel-3d-floater"
        style={{
          transformStyle: 'preserve-3d',
          animationDelay: `${floatDelaySec}s`,
          animationPlayState: playState,
        }}
      >
        <div
          className="parcel-3d-cube"
          style={{
            position: 'relative',
            width: `${size}px`,
            height: `${size}px`,
            transformStyle: 'preserve-3d',
            animationDelay: `${spinDelaySec}s`,
            animationPlayState: playState,
          }}
        >
          {sideFaces.map((f) => (
            <div key={f.key} style={f.style}>
              <span style={tape} />
              <span className="relative z-10 rounded bg-[#1B1512]/88 px-1 py-0.5 font-mono text-[7px] font-extrabold tracking-wide text-white">
                FastLivrô
              </span>
            </div>
          ))}
          <div
            style={{
              ...baseFace,
              background: 'linear-gradient(145deg, #F5C38F 0%, #E3A064 100%)',
              transform: `rotateX(90deg) translateZ(${half}px)`,
            }}
          >
            <span style={tape} />
          </div>
          <div
            style={{
              ...baseFace,
              background: '#7A451E',
              transform: `rotateX(-90deg) translateZ(${half}px)`,
            }}
          />
        </div>
      </div>

      <div
        className="parcel-3d-shadow"
        style={{
          width: `${Math.round(size * 0.9)}px`,
          height: `${Math.round(size * 0.22)}px`,
          marginTop: 16,
          borderRadius: 9999,
          background: 'radial-gradient(closest-side, rgba(20, 12, 8, 0.45), transparent 100%)',
          filter: 'blur(6px)',
          animationDelay: `${floatDelaySec}s`,
          animationPlayState: playState,
        }}
      />
    </div>
  );
}
