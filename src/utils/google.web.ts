type GoogleAuth = {
  initTokenClient(options: {
    client_id: string;
    scope: string;
    callback: (result: { access_token?: string }) => void;
    error_callback: () => void;
  }): { requestAccessToken: () => void };
};

let script: Promise<void> | undefined;
const auth = () => (window as Window & { google?: { accounts?: { oauth2?: GoogleAuth } } }).google?.accounts?.oauth2;

export async function calendarToken(): Promise<string> {
  const id = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  if (!id) throw new Error('Google 웹 클라이언트 설정을 확인해 주세요.');
  if (!auth()) {
    script ??= new Promise<void>((resolve, reject) => {
      const element = document.createElement('script');
      element.src = 'https://accounts.google.com/gsi/client';
      element.onload = () => resolve();
      element.onerror = () => { script = undefined; reject(new Error('Google 로그인 모듈을 불러오지 못했어요.')); };
      document.head.appendChild(element);
    });
    await script;
  }
  const google = auth();
  if (!google) throw new Error('Google 로그인을 사용할 수 없어요.');
  return new Promise((resolve, reject) => {
    const fail = () => reject(new Error('캘린더 읽기 권한과 팝업 허용 여부를 확인해 주세요.'));
    google.initTokenClient({
      client_id: id, scope: 'https://www.googleapis.com/auth/calendar.events.readonly',
      callback: (result) => result.access_token ? resolve(result.access_token) : fail(),
      error_callback: fail,
    }).requestAccessToken();
  });
}
