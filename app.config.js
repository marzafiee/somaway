// Adds the Google sign-in settings (docs/google-setup.md) and the friends server settings (docs/supabase-setup.md)
// to app.json from environment variables. Without them the app builds as before: Google hidden, friends on this phone only.
module.exports = ({ config }) => {
  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '';
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || '';
  const supabase = { url: process.env.EXPO_PUBLIC_SUPABASE_URL || '', anonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '' };
  const plugins = [...(config.plugins || [])];
  // iOS opens Google through a URL scheme made from the iOS client ID. Android needs no plugin.
  if (iosClientId) plugins.push(['@react-native-google-signin/google-signin', { iosUrlScheme: 'com.googleusercontent.apps.' + iosClientId.replace('.apps.googleusercontent.com', '') }]);
  return { ...config, plugins, extra: { ...config.extra, google: { webClientId, iosClientId }, supabase } };
};
