import boroPreset from '@boro/ui/tailwind-preset';
import type { Config } from 'tailwindcss';

const config: Config = {
  presets: [boroPreset],
  content: ['./src/**/*.{ts,tsx}', '../../packages/ui/src/**/*.{ts,tsx}'],
};

export default config;
