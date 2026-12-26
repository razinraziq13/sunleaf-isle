import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.cozyisland.game',
  appName: 'Sunleaf Isle',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
};

export default config;
