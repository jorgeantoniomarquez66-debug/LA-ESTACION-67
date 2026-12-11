// Configuración de Capacitor 6 para compilar el APK nativo en GitHub Actions.
// No importa @capacitor/cli directamente para mantener el entorno web liviano y sin conflictos.
// Durante el workflow de CI se convierte automáticamente a capacitor.config.json.

interface NativeCapacitorConfig {
  appId: string;
  appName: string;
  webDir: string;
  bundledWebRuntime?: boolean;
  server: {
    androidScheme: 'https' | 'http';
    cleartext: boolean;
    allowNavigation: string[];
  };
  android: {
    allowMixedContent: boolean;
    backgroundColor: string;
    captureInput: boolean;
    webContentsDebuggingEnabled: boolean;
  };
}

const config: NativeCapacitorConfig = {
  appId: 'com.laestacion67.pos',
  appName: 'Pulperia La Estacion 67',
  webDir: 'dist',
  bundledWebRuntime: false,
  server: {
    androidScheme: 'https',
    cleartext: true,
    allowNavigation: [
      '*.firebaseapp.com',
      '*.googleapis.com',
      '*.gstatic.com',
      '*.google.com',
      'accounts.google.com',
      '*.firebaseio.com',
      '*.cloudfunctions.net',
      '*.run.app',
    ],
  },
  android: {
    allowMixedContent: true,
    backgroundColor: '#0D7A3A',
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
