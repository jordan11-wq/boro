import boroPreset from '@boro/ui/tailwind-preset';
import type { Config } from 'tailwindcss';

/**
 * Extension du design system Bôrô Client (Skill 07 — Mode A : Chaleur Afrique Premium).
 * Conserve l'ADN orange vif (#F2541B) + carbone (#0E0E10), enrichi d'une surface ivoire chaude,
 * d'une police monospace (JetBrains Mono) pour tous les chiffres/codes/FCFA et d'ombres chaleureuses.
 */
const config: Config = {
  presets: [boroPreset],
  content: ['./src/**/*.{ts,tsx}', '../../packages/ui/src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: {
          50: '#FFFBF7',
          100: '#FAF6F1',
          200: '#F3ECE4',
        },
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      boxShadow: {
        warm: '0 10px 30px -8px rgba(242, 84, 27, 0.16), 0 4px 12px rgba(14, 14, 16, 0.05)',
        'card-hover': '0 18px 40px -12px rgba(14, 14, 16, 0.12), 0 4px 12px rgba(242, 84, 27, 0.06)',
        glass: '0 12px 32px rgba(14, 14, 16, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.7)',
      },
      transitionTimingFunction: {
        magnetic: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
      },
    },
  },
};

export default config;
