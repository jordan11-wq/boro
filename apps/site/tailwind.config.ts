import boroPreset from '@boro/ui/tailwind-preset';
import type { Config } from 'tailwindcss';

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
      },
    },
  },
};

export default config;
