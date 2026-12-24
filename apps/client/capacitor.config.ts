import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'ci.boro.client',
  appName: 'Nomax',
  webDir: 'out',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#F6F6F7',
    allowMixedContent: false,
  },
};

export default config;
