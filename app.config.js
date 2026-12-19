// 네이티브 Google 로그인에 필요한 iOS URL scheme은 앱마다 다르다.
module.exports = ({ config }) => {
  const iosId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
  if (!iosId) return config;
  if (!/^[\w-]+\.apps\.googleusercontent\.com$/.test(iosId)) throw Error('Google iOS client ID 형식을 확인해 주세요.');
  const iosUrlScheme = iosId.split('.').reverse().join('.');
  return { ...config, plugins: [...(config.plugins ?? []), ['@react-native-google-signin/google-signin', { iosUrlScheme }]] };
};
