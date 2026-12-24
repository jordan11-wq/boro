'use client';

import {
  searchAbidjanPlaces,
  searchLocalAbidjanPlaces,
  type AbidjanPlaceSuggestion,
} from '@boro/core';
import { MapPin, Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { cn } from '../utils/cn';

export interface PlaceSearchInputProps {
  value?: string;
  placeholder?: string;
  ariaLabel?: string;
  compact?: boolean;
  onSelect: (place: AbidjanPlaceSuggestion) => void;
  onClear?: () => void;
  className?: string;
}

/**
 * Barre de recherche de lieux à Abidjan (repères locaux instantanés + OpenStreetMap Photon gratuit).
 * Fonctionne sans clé API et reste utilisable même en 3G lente ou hors ligne.
 */
export function PlaceSearchInput({
  value,
  placeholder = 'Rechercher un quartier, une pharmacie, un carrefour…',
  ariaLabel = 'Rechercher un lieu à Abidjan',
  compact = false,
  onSelect,
  onClear,
  className,
}: PlaceSearchInputProps) {
  const [query, setQuery] = useState(value ?? '');
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<AbidjanPlaceSuggestion[]>(() =>
    searchLocalAbidjanPlaces(value ?? '', 6),
  );
  const [searching, setSearching] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (value !== undefined) {
      setQuery(value);
    }
  }, [value]);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    setResults(searchLocalAbidjanPlaces(trimmed, 6));
    if (trimmed.length < 2) {
      setSearching(false);
      return;
    }

    const controller = new AbortController();
    setSearching(true);
    const timer = setTimeout(() => {
      void searchAbidjanPlaces(trimmed, { signal: controller.signal, limit: 6 })
        .then((list) => {
          if (!controller.signal.aborted) {
            setResults(list);
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setSearching(false);
          }
        });
    }, 260);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      <div
        className={cn(
          compact
            ? 'flex items-center gap-1.5 bg-transparent'
            : 'flex min-h-[48px] items-center gap-2.5 rounded-2xl border border-surface-border bg-surface px-3.5 focus-within:border-brand-500',
        )}
      >
        {!compact && <Search className="h-4 w-4 shrink-0 text-brand-500" aria-hidden="true" />}
        <input
          type="search"
          aria-label={ariaLabel}
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            if (!e.target.value.trim()) {
              onClear?.();
            }
          }}
          placeholder={placeholder}
          className={cn(
            'w-full bg-transparent text-sm text-ink-950 placeholder:text-ink-400 focus:outline-none',
            compact ? 'font-bold' : 'font-medium',
          )}
        />
        {query && (
          <button
            type="button"
            aria-label="Effacer la recherche"
            onClick={() => {
              setQuery('');
              setResults(searchLocalAbidjanPlaces('', 6));
              onClear?.();
            }}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-ink-400 hover:bg-surface-muted hover:text-ink-950"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {open && (
        <div
          role="listbox"
          aria-label="Suggestions d'adresses à Abidjan"
          className="absolute inset-x-0 top-[calc(100%+6px)] z-50 max-h-64 overflow-y-auto rounded-2xl border border-surface-border bg-surface p-1.5 shadow-elevated"
        >
          {results.length === 0 ? (
            <p className="px-3 py-2.5 text-xs text-ink-500">
              {searching
                ? 'Recherche sur la carte d’Abidjan…'
                : 'Aucun lieu trouvé — cliquez sur la carte ou sur l’épingle pour choisir le point.'}
            </p>
          ) : (
            results.map((item) => (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={false}
                onClick={() => {
                  onSelect(item);
                  setQuery(`${item.commune} · ${item.label}`);
                  setOpen(false);
                }}
                className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-surface-muted"
              >
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-ink-950">{item.label}</p>
                  <p className="truncate text-xs text-ink-500">{item.subtitle}</p>
                </div>
                <span className="shrink-0 rounded-pill bg-surface-subtle px-2 py-0.5 text-[10px] font-bold text-ink-500">
                  {item.commune}
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
