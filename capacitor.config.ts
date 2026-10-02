import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.cyberguardai.app',
  appName: 'CyberGuard AI',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
}

export default config