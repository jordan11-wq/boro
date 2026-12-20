export const SITE_LINKS = {
  clientAppUrl: process.env.NEXT_PUBLIC_CLIENT_APP_URL ?? 'https://boro-client.vercel.app',
  driverAppUrl: process.env.NEXT_PUBLIC_DRIVER_APP_URL ?? 'https://boro-livreur.vercel.app',
  playStoreClientUrl:
    process.env.NEXT_PUBLIC_PLAY_STORE_CLIENT_URL ??
    'https://play.google.com/store/apps/details?id=ci.boro.client',
  playStoreDriverUrl:
    process.env.NEXT_PUBLIC_PLAY_STORE_DRIVER_URL ??
    'https://play.google.com/store/apps/details?id=ci.boro.livreur',
  whatsappOrderUrl:
    'https://wa.me/2250700000000?text=Bonjour%20B%C3%B4r%C3%B4%2C%20je%20souhaite%20envoyer%20un%20colis%20%C3%A0%20Abidjan.',
  whatsappDriverUrl:
    'https://wa.me/2250700000000?text=Bonjour%20B%C3%B4r%C3%B4%2C%20je%20souhaite%20devenir%20livreur%20partenaire%20%C3%A0%20Abidjan.',
} as const;
