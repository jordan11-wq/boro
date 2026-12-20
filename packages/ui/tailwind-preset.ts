import type { Config } from 'tailwindcss';

/**
 * Preset Tailwind Bôrô — dérivé directement des 4 captures d'inspiration
 * (docs/screenshots/01..04) : orange vif, noir profond, surfaces blanches épurées,
 * pilules de statut pastel et cibles tactiles >= 56 px pour petits écrans Android.
 */
export const boroPreset: Partial<Config> = {
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#FFF4EE',
          100: '#FFE5D6',
          200: '#FFC6A8',
          300: '#FF9E70',
          400: '#FF6B2C',
          500: '#F2541B',
          DEFAULT: '#F2541B',
          600: '#E04310',
          700: '#BA320C',
          800: '#942911',
          900: '#782412',
        },
        ink: {
          950: '#0E0E10',
          DEFAULT: '#0E0E10',
          900: '#18181B',
          700: '#3F3F46',
          500: '#6B7280',
          400: '#9CA3AF',
          200: '#E5E7EB',
          100: '#F3F4F6',
        },
        surface: {
          DEFAULT: '#FFFFFF',
          muted: '#F6F6F7',
          subtle: '#F9F9FA',
          border: '#ECECEF',
        },
        status: {
          'success-bg': '#E9F9EF',
          'success-fg': '#16A34A',
          'info-bg': '#EAF3FF',
          'info-fg': '#2563EB',
          'warning-bg': '#FFF3E6',
          'warning-fg': '#EA580C',
          'danger-bg': '#FEECEC',
          'danger-fg': '#DC2626',
        },
      },
      fontFamily: {
        sans: [
          'Plus Jakarta Sans',
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
      },
      borderRadius: {
        card: '1.25rem',
        sheet: '1.75rem',
        squircle: '1rem',
        pill: '9999px',
      },
      minHeight: {
        touch: '56px',
      },
      boxShadow: {
        card: '0 2px 12px rgba(14, 14, 16, 0.05)',
        elevated: '0 10px 30px rgba(14, 14, 16, 0.08)',
        sheet: '0 -8px 30px rgba(14, 14, 16, 0.10)',
        cta: '0 8px 20px rgba(242, 84, 27, 0.28)',
      },
    },
  },
};

export default boroPreset;
