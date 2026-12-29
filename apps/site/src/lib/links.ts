const CLIENT_BASE = (process.env.NEXT_PUBLIC_CLIENT_APP_URL ?? 'http://localhost:3001').replace(
  /\/+$/,
  '',
);
const DRIVER_BASE = (process.env.NEXT_PUBLIC_DRIVER_APP_URL ?? 'http://localhost:3002').replace(
  /\/+$/,
  '',
);
const ADMIN_BASE = (process.env.NEXT_PUBLIC_ADMIN_APP_URL ?? 'http://localhost:3003').replace(
  /\/+$/,
  '',
);

export const SITE_LINKS = {
  clientAppUrl: CLIENT_BASE,
  clientOrderUrl: `${CLIENT_BASE}/accueil`,
  clientSignupUrl: `${CLIENT_BASE}/inscription?next=/accueil`,
  driverAppUrl: DRIVER_BASE,
  driverSignupUrl: `${DRIVER_BASE}/inscription`,
  adminAppUrl: `${ADMIN_BASE}/login`,
  playStoreClientUrl:
    process.env.NEXT_PUBLIC_PLAY_STORE_CLIENT_URL?.trim() || `${CLIENT_BASE}/inscription?next=/accueil`,
  playStoreDriverUrl:
    process.env.NEXT_PUBLIC_PLAY_STORE_DRIVER_URL?.trim() || `${DRIVER_BASE}/inscription`,
  whatsappOrderUrl:
    'https://wa.me/2250779528330?text=Bonjour%20FastLivr%C3%B4%2C%20je%20souhaite%20envoyer%20un%20colis%20%C3%A0%20Abidjan.',
  whatsappDriverUrl:
    'https://wa.me/2250779528330?text=Bonjour%20FastLivr%C3%B4%2C%20je%20souhaite%20devenir%20livreur%20partenaire%20%C3%A0%20Abidjan.',
} as const;
