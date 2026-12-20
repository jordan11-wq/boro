'use client';

import { formatFcfa } from '@boro/core';
import { useState } from 'react';

import { cn } from '../utils/cn';

export interface AreaChartPoint {
  label: string;
  orders: number;
  revenueFcfa: number;
}

export interface RevenueAreaChartProps {
  data: readonly AreaChartPoint[];
  className?: string;
}

/**
 * Courbe lissée Volume & Revenus (Admin Command Center), zéro dépendance lourde.
 */
export function RevenueAreaChart({ data, className }: RevenueAreaChartProps) {
  const [selectedIndex, setSelectedIndex] = useState(Math.max(0, data.length - 1));
  const activePoint = data[selectedIndex] ?? data[0];

  if (!activePoint) return null;

  const width = 560;
  const height = 180;
  const padX = 16;
  const padY = 18;
  const maxVal = Math.max(...data.map((d) => d.revenueFcfa), 1);

  const coords = data.map((point, index) => {
    const x =
      data.length > 1
        ? padX + (index / (data.length - 1)) * (width - padX * 2)
        : width / 2;
    const y = height - padY - (point.revenueFcfa / maxVal) * (height - padY * 2);
    return { x, y, point };
  });

  const linePath = coords.reduce((acc, curr, idx) => {
    if (idx === 0) return `M ${curr.x} ${curr.y}`;
    const prev = coords[idx - 1];
    if (!prev) return acc;
    const cx = (prev.x + curr.x) / 2;
    return `${acc} C ${cx} ${prev.y}, ${cx} ${curr.y}, ${curr.x} ${curr.y}`;
  }, '');

  const first = coords[0];
  const last = coords[coords.length - 1];
  const areaPath =
    first && last
      ? `${linePath} L ${last.x} ${height - padY} L ${first.x} ${height - padY} Z`
      : '';

  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-semibold text-ink-700">
            <span className="h-2.5 w-2.5 rounded-full bg-brand-500" />
            Revenus FCFA
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-ink-500">
            <span className="h-2.5 w-2.5 rounded-full bg-brand-200" />
            Courses : {activePoint.orders}
          </span>
        </div>
        <span className="rounded-pill bg-surface-muted px-3 py-1 font-bold text-ink-950 tabular-nums">
          {activePoint.label} · {formatFcfa(activePoint.revenueFcfa)} ({activePoint.orders} courses)
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-44 w-full overflow-visible"
        role="img"
        aria-label="Courbe des revenus sur 7 jours"
      >
        <defs>
          <linearGradient id="boroAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F2541B" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#F2541B" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* Grille horizontale subtile */}
        {[0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = height - padY - ratio * (height - padY * 2);
          return (
            <line
              key={ratio}
              x1={padX}
              y1={y}
              x2={width - padX}
              y2={y}
              stroke="#ECECEF"
              strokeDasharray="4 4"
            />
          );
        })}

        <path d={areaPath} fill="url(#boroAreaGrad)" />
        <path
          d={linePath}
          fill="none"
          stroke="#F2541B"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {coords.map((c, idx) => {
          const isSelected = idx === selectedIndex;
          return (
            <g key={c.point.label} onClick={() => setSelectedIndex(idx)} className="cursor-pointer">
              <circle cx={c.x} cy={c.y} r="14" fill="transparent" />
              <circle
                cx={c.x}
                cy={c.y}
                r={isSelected ? 5.5 : 3.5}
                fill={isSelected ? '#F2541B' : '#FFFFFF'}
                stroke="#F2541B"
                strokeWidth="2.5"
              />
            </g>
          );
        })}
      </svg>

      <div className="grid grid-cols-7 text-center text-xs font-medium text-ink-500">
        {data.map((point, idx) => (
          <button
            key={point.label}
            type="button"
            onClick={() => setSelectedIndex(idx)}
            className={cn(
              'rounded-lg py-1 transition-colors',
              idx === selectedIndex ? 'font-extrabold text-brand-600 bg-brand-50' : 'hover:text-ink-950',
            )}
          >
            {point.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export interface BarChartPoint {
  label: string;
  amountFcfa: number;
  highlight?: boolean;
}

export interface WeeklyBarChartProps {
  data: readonly BarChartPoint[];
  className?: string;
}

/**
 * Histogramme hebdomadaire des gains livreur (Cockpit Web Livreur).
 */
export function WeeklyBarChart({ data, className }: WeeklyBarChartProps) {
  const [selectedIndex, setSelectedIndex] = useState(
    Math.max(
      0,
      data.findIndex((d) => d.highlight),
    ),
  );
  const maxVal = Math.max(...data.map((d) => d.amountFcfa), 1);
  const active = data[selectedIndex] ?? data[0];

  return (
    <div className={cn('space-y-3', className)}>
      {active && (
        <div className="flex items-center justify-between text-xs text-ink-500">
          <span>Jour sélectionné : <strong className="text-ink-950">{active.label}</strong></span>
          <span className="font-extrabold text-brand-600 tabular-nums">
            {formatFcfa(active.amountFcfa)}
          </span>
        </div>
      )}
      <div className="flex h-36 items-end gap-2.5 pt-2">
        {data.map((bar, idx) => {
          const pct = Math.max(12, Math.round((bar.amountFcfa / maxVal) * 100));
          const isSelected = idx === selectedIndex;
          const isMuted = idx >= 5 && !isSelected;
          return (
            <button
              key={bar.label}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              aria-label={`${bar.label} : ${formatFcfa(bar.amountFcfa)}`}
              className="group flex h-full flex-1 flex-col items-center justify-end gap-2 focus-visible:outline-none"
            >
              <div className="flex h-full w-full items-end">
                <div
                  style={{ height: `${pct}%` }}
                  className={cn(
                    'w-full rounded-t-xl transition-all duration-200',
                    isSelected
                      ? 'bg-brand-500 shadow-cta'
                      : isMuted
                        ? 'bg-ink-200 group-hover:bg-brand-300'
                        : 'bg-brand-400/90 group-hover:bg-brand-500',
                  )}
                />
              </div>
              <span
                className={cn(
                  'text-xs font-semibold',
                  isSelected ? 'text-ink-950 font-extrabold' : 'text-ink-500',
                )}
              >
                {bar.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
