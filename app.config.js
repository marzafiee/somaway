// Adds the Google sign-in settings to app.json from environment variables (see docs/google-setup.md).
// Without them the app builds as before and keeps Google hidden.
module.exports = ({ config }) => {
  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '';
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || '';
  const plugins = [...(config.plugins || [])];
  // iOS opens Google through a URL scheme made from the iOS client ID. Android needs no plugin.
  if (iosClientId) plugins.push(['@react-native-google-signin/google-signin', { iosUrlScheme: 'com.googleusercontent.apps.' + iosClientId.replace('.apps.googleusercontent.com', '') }]);
  return { ...config, plugins, extra: { ...config.extra, google: { webClientId, iosClientId } } };
};
