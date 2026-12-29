'use client';

import { Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';

const STORAGE_KEY = 'nomax-theme';

export function ThemeToggle() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const current = document.documentElement.getAttribute('data-theme');
    setTheme(current === 'dark' ? 'dark' : 'light');
    setMounted(true);

    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const onSystemChange = (e: MediaQueryListEvent) => {
      try {
        if (!localStorage.getItem(STORAGE_KEY)) {
          const next = e.matches ? 'dark' : 'light';
          document.documentElement.setAttribute('data-theme', next);
          setTheme(next);
        }
      } catch {
        // ignore storage errors
      }
    };
    mq.addEventListener('change', onSystemChange);
    return () => mq.removeEventListener('change', onSystemChange);
  }, []);

  const toggle = () => {
    const next: 'light' | 'dark' = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    setTheme(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  const isDark = mounted && theme === 'dark';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Passer en mode clair' : 'Passer en mode sombre'}
      onClick={toggle}
      className="inline-flex h-11 min-w-[44px] shrink-0 items-center justify-center rounded-full px-0.5 focus-visible:outline-none"
    >
      <span
        className="relative inline-flex h-[28px] w-[52px] items-center rounded-full border p-[2px] transition-colors duration-300"
        style={{
          borderColor: 'var(--border-strong, rgba(15, 23, 42, 0.2))',
          backgroundColor: 'var(--surface-muted, #E2E8F0)',
        }}
      >
        <span
          className="flex h-[22px] w-[22px] items-center justify-center rounded-full shadow-sm transition-transform duration-300"
          style={{
            backgroundColor: 'var(--surface, #FFFFFF)',
            color: isDark ? '#60A5FA' : '#F05A28',
            transform: isDark ? 'translateX(24px)' : 'translateX(0px)',
            transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {isDark ? (
            <Moon className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Sun className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </span>
      </span>
    </button>
  );
}
