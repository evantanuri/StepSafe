// Menyuntikkan API key Google Maps Android dari environment saat build.
// Key tidak boleh ditulis di app.json atau di-commit. Untuk EAS Build, simpan
// sebagai environment variable EAS bernama GOOGLE_MAPS_ANDROID_API_KEY.
// Expo Go tidak memerlukan key ini.
export default ({ config }) => {
  const androidGoogleMapsApiKey = process.env.GOOGLE_MAPS_ANDROID_API_KEY;
  if (!androidGoogleMapsApiKey) return config;
  return {
    ...config,
    plugins: [...(config.plugins ?? []), ['react-native-maps', { androidGoogleMapsApiKey }]],
  };
};
