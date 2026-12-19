import Constants from 'expo-constants';
import { Platform } from 'react-native';

const scope = 'https://www.googleapis.com/auth/calendar.events.readonly';

export async function calendarToken(): Promise<string> {
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
  if (Constants.executionEnvironment === 'storeClient')
    throw new Error('Google 캘린더는 개발 빌드 또는 웹에서 연결해 주세요.');
  if (Platform.OS === 'ios' && !iosClientId) throw new Error('Google iOS 클라이언트 설정을 확인해 주세요.');
  try {
    const { GoogleSignin } = await import('@react-native-google-signin/google-signin');
    GoogleSignin.configure({ iosClientId, scopes: [scope] });
    if (Platform.OS === 'android') await GoogleSignin.hasPlayServices();
    const result = await GoogleSignin.signIn();
    if (result.type === 'success') {
      if (!result.data.scopes.includes(scope)) {
        const grant = await GoogleSignin.addScopes({ scopes: [scope] });
        if (!grant || grant.type !== 'success') throw new Error();
      }
      return (await GoogleSignin.getTokens()).accessToken;
    }
  } catch {
    throw new Error('Google 로그인 설정과 캘린더 읽기 권한을 확인해 주세요.');
  }
  throw new Error('캘린더 연결을 취소했어요.');
}
