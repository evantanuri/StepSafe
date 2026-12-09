// Konfigurasi Jest khusus uji integrasi live ke backend StepSafe.
// Tidak memakai preset jest-expo karena preset itu mengganti fetch global
// dengan stub; uji live butuh fetch Node yang sungguhan.
// rootDir otomatis folder file ini.
module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/__tests__/live/**/*.live.test.ts'],
  transform: {
    '^.+\\.[jt]sx?$': ['babel-jest', { presets: ['babel-preset-expo'] }],
  },
  // babel-preset-expo membaca EXPO_PUBLIC_* lewat modul ESM expo/virtual/env.
  transformIgnorePatterns: ['/node_modules/(?!expo/virtual/)'],
};
